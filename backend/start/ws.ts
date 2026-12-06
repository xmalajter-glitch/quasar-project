import { Secret } from '@adonisjs/core/helpers'
import Ws from '#services/ws'
import User from '#models/user'
import ChannelUser from '#models/channel_user'

// Naštartujeme Socket.io server
Ws.boot()

const STATUSES = ['online', 'dnd', 'offline']

// userId -> aktuálny stav ('online' | 'dnd' | 'offline')
const presence = new Map<number, string>()
// userId -> počet otvorených spojení (viac tabov/okien)
const connections = new Map<number, number>()

// Overenie pouzivatela pri pripojeni: klient posiela rovnaky access token ako pre API
// (io(url, { auth: { token } })). Bez platneho tokenu sa spojenie odmietne.
Ws.io?.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token
    if (typeof token !== 'string' || !token) return next(new Error('unauthorized'))

    const accessToken = await User.accessTokens.verify(new Secret(token))
    if (!accessToken) return next(new Error('unauthorized'))

    const user = await User.find(accessToken.tokenableId)
    if (!user) return next(new Error('unauthorized'))

    socket.data.userId = user.id
    socket.data.nickname = user.nickname
    next()
  } catch {
    next(new Error('unauthorized'))
  }
})

// Počúvame na nové pripojenia od klientov
Ws.io?.on('connection', (socket) => {
  const userId: number = socket.data.userId
  console.log(`New WebSocket connection ${socket.id} (user ${userId})`)

  // Vsetky spojenia pouzivatela (na ich adresovanie zo servera)
  socket.join(`user_${userId}`)
  connections.set(userId, (connections.get(userId) ?? 0) + 1)

  // Stav posiela klient uz pri pripojeni, aby sa offline pouzivatel nepripojil do miestnosti
  const initialStatus = socket.handshake.auth?.status
  presence.set(userId, STATUSES.includes(initialStatus) ? initialStatus : 'online')

  // Osobne udalosti (pozvanka, ban, revoke) chodia iba ked pouzivatel nie je offline
  if (presence.get(userId) !== 'offline') socket.join(`inbox_${userId}`)

  // Klient po pripojení povie, v akom je stave (identitu uz pozname z tokenu)
  socket.on('identify', (payload) => {
    const status = STATUSES.includes(payload?.status) ? payload.status : 'online'
    setStatus(status)

    // novému klientovi pošli stav všetkých
    socket.emit('presence:all', Object.fromEntries(presence))
  })

  // Zmena stavu (online / dnd / offline)
  socket.on('setStatus', (status) => {
    if (!STATUSES.includes(status)) return
    setStatus(status)
  })

  // V offline stave pouzivatelovi neprichadzaju spravy ani udalosti kanalov:
  // jeho spojenia opustia miestnosti kanalov aj osobnu miestnost. Po navrate do
  // online/dnd sa vrati do osobnej miestnosti a klient sa znovu pripoji do kanalov.
  async function setStatus(status: string) {
    presence.set(userId, status)
    Ws.io?.emit('presence:update', { userId, status })

    if (status !== 'offline') {
      Ws.io?.in(`user_${userId}`).socketsJoin(`inbox_${userId}`)
      return
    }

    const sockets = (await Ws.io?.in(`user_${userId}`).fetchSockets()) ?? []
    for (const s of sockets) {
      const rooms = [...s.rooms].filter((r) => r.startsWith('channel_') || r === `inbox_${userId}`)
      rooms.forEach((r) => s.leave(r))
    }
  }

  // Do miestnosti kanala sa moze pripojit iba jeho aktivny clen, a nie v offline stave
  socket.on('joinChannel', async (channelId) => {
    const id = Number(channelId)
    if (!Number.isInteger(id)) return
    if (presence.get(userId) === 'offline') return

    const membership = await ChannelUser.query()
      .where('channelId', id)
      .where('userId', userId)
      .where('status', 'active')
      .first()

    if (!membership) return
    if (presence.get(userId) === 'offline') return // medzitym sa prepol do offline
    socket.join(`channel_${id}`)
  })

  // Keď z kanála odíde
  socket.on('leaveChannel', (channelId) => {
    socket.leave(`channel_${channelId}`)
  })

  // Živé písanie a náhľad rozpísaného textu (iba pre členov v danej miestnosti)
  socket.on('typing:update', (payload) => {
    const id = Number(payload?.channelId)
    if (!Number.isInteger(id)) return

    // Overíme, že je socket naozaj pripojený v tomto kanáli
    if (!socket.rooms.has(`channel_${id}`)) return

    const text = typeof payload?.text === 'string' ? payload.text : ''

    // Nickname from the token, not the payload, so it can't be spoofed
    socket.to(`channel_${id}`).emit('typing:update', {
      channelId: id,
      userId,
      nickname: socket.data.nickname,
      text,
    })
  })

  socket.on('disconnect', () => {
    const left = (connections.get(userId) ?? 1) - 1
    if (left <= 0) {
      // posledné spojenie zatvorené -> offline
      connections.delete(userId)
      presence.set(userId, 'offline')
      Ws.io?.emit('presence:update', { userId, status: 'offline' })
    } else {
      connections.set(userId, left)
    }
  })
})

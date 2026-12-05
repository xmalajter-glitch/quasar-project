import type { HttpContext } from '@adonisjs/core/http'
import Message from '#models/message'
import ChannelUser from '#models/channel_user'
import Ws from '#services/ws'
import Channel from '#models/channel'
import { DateTime } from 'luxon'
import { messageValidator } from '#validators/message'

export default class MessagesController {
  
  // Ziskanie vsetkych sprav pre dany kanal
  async index({ params, request, auth, response }: HttpContext) {
    const currentUser = auth.use('api').user!
    const channelId = params.channel_id

    // Overnie ci je pouzivatel clenom kanala a ci ma aktivny status
    const isMember = await ChannelUser.query()
      .where('channelId', channelId)
      .where('userId', currentUser.id)
      .where('status', 'active')
      .first()

    if (!isMember) {
      return response.forbidden({ message: 'You do not have access to messages in this channel.' })
    }

    // Strankovanie pre infinite scroll: ?limit=30&before=<id najstarsej nacitanej spravy>
    const limit = Math.min(Math.max(Number(request.input('limit')) || 30, 1), 100)
    const before = Number(request.input('before')) || null

    // Nacitame jednu stranku od najnovsich, starsie nez "before"
    const query = Message.query()
      .where('channelId', channelId)
      .preload('user', (userQuery) => {
        userQuery.select('id', 'nickname')
      })
      .orderBy('id', 'desc')
      .limit(limit)

    if (before) query.where('id', '<', before)

    const messages = await query

    // Klientovi ich vratime od najstarsich po najnovsie
    return response.ok(messages.reverse())
  }

  // Ulozenie novej spravy do databazy
  async store({ request, params, auth, response }: HttpContext) {
    const currentUser = auth.use('api').user!
    const channelId = params.channel_id
    const { content } = await request.validateUsing(messageValidator)

    // Overenie, ci je pouzivatel clenom kanala a ci ma aktivny status
    const isMember = await ChannelUser.query()
      .where('channelId', channelId)
      .where('userId', currentUser.id)
      .where('status', 'active')
      .first()

    if (!isMember) {
      return response.forbidden({ message: 'You cannot send messages to this channel.' })
    }

    // Kontrola, ci sprava obsahuje mention
    const isMention = content.includes('@')

    // Ulozenie do databazy
    const message = await Message.create({
      userId: currentUser.id,
      channelId: channelId,
      content: content,
      isMention: isMention
    })

    // Nova sprava = aktivita v kanali (neaktivne kanaly po 30 dnoch zanikaju)
    await Channel.query().where('id', channelId).update({ lastActivityAt: DateTime.now() })

    await message.load('user', (userQuery) => {
      userQuery.select('id', 'nickname')
    })

    // Rozposlanie spravy vsetkym uzivatelom, ktory su akualne v kanali
    Ws.io?.to(`channel_${channelId}`).emit('new:message', message)

    return response.created(message)
  }
}
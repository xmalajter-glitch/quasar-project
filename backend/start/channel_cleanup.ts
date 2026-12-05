import { DateTime } from 'luxon'
import Channel from '#models/channel'
import Ws from '#services/ws'

// Kanal bez novej spravy viac ako 30 dni zanika (jeho nazov je potom opat volny)
const INACTIVE_DAYS = 30
const CHECK_INTERVAL_MS = 60 * 60 * 1000

async function deleteInactiveChannels() {
  const limit = DateTime.now().minus({ days: INACTIVE_DAYS })
  const channels = await Channel.query().where('lastActivityAt', '<', limit.toSQL()!)

  for (const channel of channels) {
    // Spravy a clenstva sa vymazu vdaka ON DELETE CASCADE
    await channel.delete()
    Ws.io?.to(`channel_${channel.id}`).emit('channel:deleted', {
      channelId: channel.id,
      channelName: channel.channelName,
      deletedBy: null,
    })
  }

  if (channels.length > 0) {
    console.log(`Deleted ${channels.length} inactive channel(s)`)
  }
}

function run() {
  deleteInactiveChannels().catch((error) => console.error('Inactive channel cleanup failed:', error))
}

run()
setInterval(run, CHECK_INTERVAL_MS).unref()

<template>
  <CreateChannelDialog v-model="createDialog" @create="handleAddChannel" />

  <q-layout view="hHh LpR fFf">
    <!-- Hlavicka -->
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-btn dense flat round icon="menu" @click="toggleLeftDrawer" />

        <q-toolbar-title>
          <q-icon name="tag" v-if="store.currentChannel.type === 'public'" />
          <q-icon name="lock" v-else />
          {{ store.currentChannel.name }}
        </q-toolbar-title>

        <!-- Prepinanie stavu pouzivatela a notifikacii -->
        <q-btn
          flat
          no-caps
          icon="account_circle"
          :label="authStore.user?.nickname || authStore.user?.name || $t('layout.unknownUser')"
          style="margin-right: 4px"
        >
          <q-badge floating :color="statusColor" rounded />
          <q-menu>
            <q-list style="min-width: 210px">
              <q-item clickable v-close-popup @click="setStatus('online')">
                <q-item-section avatar>
                  <q-icon color="positive" name="fiber_manual_record" />
                </q-item-section>
                <q-item-section>{{ $t('layout.status.online') }}</q-item-section>
              </q-item>
              <q-item clickable v-close-popup @click="setStatus('dnd')">
                <q-item-section avatar>
                  <q-icon color="negative" name="remove_circle" />
                </q-item-section>
                <q-item-section>{{ $t('layout.status.dnd') }}</q-item-section>
              </q-item>
              <q-item clickable v-close-popup @click="setStatus('offline')">
                <q-item-section avatar>
                  <q-icon color="grey" name="radio_button_unchecked" />
                </q-item-section>
                <q-item-section>{{ $t('layout.status.offline') }}</q-item-section>
              </q-item>

              <q-separator />

              <!-- Prepinac notifikacii -->
              <q-item tag="label" v-ripple>
                <q-item-section>
                  <q-item-label caption>{{ $t('layout.notifyOnlyMentions') }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-toggle color="primary" v-model="store.settings.notifyOnlyMentions" />
                </q-item-section>
              </q-item>

              <q-separator />

              <q-item clickable v-close-popup @click="enableNotifications">
                <q-item-section avatar><q-icon name="notifications" /></q-item-section>
                <q-item-section>{{ $t('layout.enableNotifications') }}</q-item-section>
              </q-item>

              <q-item clickable v-close-popup @click="logout">
                <q-item-section avatar><q-icon name="logout" /></q-item-section>
                <q-item-section>{{ $t('layout.logout') }}</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>

        <!-- Zobrazenie jednotlivych clenov kanala -->
        <q-btn dense flat round icon="people" @click="toggleRightDrawer">
          <q-tooltip>{{ $t('layout.membersTooltip') }}</q-tooltip>
        </q-btn>
      </q-toolbar>
    </q-header>

    <!-- Zoznam kanalov -->
    <q-drawer show-if-above v-model="leftDrawerOpen" side="left" bordered :width="250">
      <q-list>
        <q-item>
          <q-item-section>
            <q-item-label header class="q-pa-none">{{ $t('layout.channels') }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-btn flat round dense icon="add" @click="createDialog = !createDialog">
              <q-tooltip>{{ $t('channel.new') }}</q-tooltip>
            </q-btn>
          </q-item-section>
        </q-item>

        <!-- Vykreslenie kanalov -->
        <q-item
          v-for="channel in sortedChannels"
          :key="channel.name"
          clickable
          v-ripple
          :active="store.currentChannel.name === channel.name"
          active-class="bg-blue-1 text-primary text-bold"
          @click="selectChannel(channel)"
        >
          <!-- Opustenie kanala pomocou stlacenia mysi -->
          <q-menu context-menu>
            <q-list dense style="min-width: 120px">
              <q-item clickable v-close-popup @click="leaveChannel(channel)">
                <q-item-section class="text-negative">{{ $t('layout.leaveChannel') }}</q-item-section>
              </q-item>
              <q-item
                v-if="channel.adminId === authStore.user?.id"
                clickable
                v-close-popup
                @click="deleteChannel(channel)"
              >
                <q-item-section class="text-negative">{{ $t('layout.deleteChannel') }}</q-item-section>
              </q-item>
            </q-list>
          </q-menu>

          <q-item-section avatar style="min-width: 30px">
            <q-icon :name="channel.type === 'public' ? 'tag' : 'lock'" size="sm" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ channel.name }}</q-item-label>
          </q-item-section>

          <!-- Pozvanka -->
          <q-item-section side v-if="channel.isInvited">
            <q-badge color="orange" :label="$t('layout.invited')" />
          </q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <!-- Zoznam pouzivatelov v danom kanali -->
    <q-drawer v-model="store.ui.rightDrawerOpen" side="right" bordered :width="250">
      <q-list>
        <q-item-label header>{{ $t('layout.members', { channel: store.currentChannel.name }) }}</q-item-label>
        <q-item v-for="user in channelUsers" :key="user.nick" clickable v-ripple>
          <q-item-section avatar>
            <q-avatar color="primary" text-color="white" size="md">
              {{ user.nick.charAt(0).toUpperCase() }}
            </q-avatar>
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ user.nick }}</q-item-label>
            <q-item-label caption v-if="user.isAdmin">{{ $t('layout.admin') }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon
              :name="(store.presence[user.id] ?? 'offline') === 'offline' ? 'radio_button_unchecked' : 'fiber_manual_record'"
              :color="{ online: 'positive', dnd: 'negative' }[store.presence[user.id]] ?? 'grey'"
              size="xs"
            />
          </q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <!-- Hlavny obsah -->
    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { api } from '../boot/axios'
import { store, removeChannel, joinChannel, selectChannel, selectChannelById } from '../store.js'
import { useAuthStore } from '../stores/auth'
import { socket } from '../socket.js'
import CreateChannelDialog from '@/components/CreateChannelDialog.vue'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'

const router = useRouter()
const route = useRoute()
const $q = useQuasar()
const { t } = useI18n()
const authStore = useAuthStore()

const leftDrawerOpen = ref(false)
const createDialog = ref(false)
const channelUsers = ref([])

// Stav uzivatela (online / dnd / offline)
function identify() {
  if (!authStore.user?.id) return
  socket.emit('identify', {
    userId: authStore.user.id,
    status: store.currentUser.status,
  })
}

function onPresenceAll(all) {
  Object.entries(all).forEach(([id, st]) => {
    store.presence[id] = st
  })
}

function onPresenceUpdate({ userId, status }) {
  store.presence[userId] = status
}

// Kanal zrusil spravca -> v offline rezime ignorujeme, zosynchronizuje sa po navrate
function onChannelDeleted({ channelId, channelName, deletedBy }) {
  if (store.currentUser.status === 'offline') return
  const removed = removeChannel(c => Number(c.id) === Number(channelId))
  if (removed && deletedBy !== authStore.user?.id) {
    // deletedBy = null -> kanal zanikol po 30 dnoch bez aktivity
    const key = deletedBy === null ? 'layout.notify.channelExpired' : 'layout.notify.channelDeleted'
    $q.notify({ type: 'warning', message: t(key, { channel: channelName }) })
  }
}

// Zmena clenov otvoreneho kanala (join, invite, kick, cancel) -> obnovime zoznam clenov
function onMembersChanged({ channelId }) {
  if (store.currentUser.status === 'offline') return
  if (Number(channelId) === Number(store.currentChannel?.id)) store.ui.membersRefresh++
}

// Trvale vyhodenie z kanala -> v offline rezime ignorujeme, zosynchronizuje sa po navrate
function onChannelBanned({ channelId, channelName, bannedBy }) {
  if (store.currentUser.status === 'offline') return
  removeChannel(c => Number(c.id) === Number(channelId))
  $q.notify({
    type: 'negative',
    icon: 'block',
    message: bannedBy
      ? t('layout.notify.bannedByAdmin', { admin: bannedBy, channel: channelName })
      : t('layout.notify.bannedByVote', { channel: channelName })
  })
}

// Spravca odobral pouzivatela zo sukromneho kanala (/revoke) -> v offline rezime ignorujeme
function onChannelRevoked({ channelId, channelName, revokedBy }) {
  if (store.currentUser.status === 'offline') return
  removeChannel(c => Number(c.id) === Number(channelId))
  $q.notify({
    type: 'warning',
    icon: 'person_remove',
    message: t('layout.notify.revoked', { admin: revokedBy, channel: channelName })
  })
}

// Pozvanka do kanala -> v offline rezime ju ignorujeme, pride az po prepnuti do online/dnd
function onChannelInvited({ channel, invitedBy }) {
  if (store.currentUser.status === 'offline') return

  const existing = store.channels.find(c => Number(c.id) === Number(channel.id))
  if (existing) {
    existing.isInvited = true
  } else {
    store.channels.push({
      id: channel.id,
      name: channel.channelName,
      type: channel.isPrivate ? 'private' : 'public',
      adminId: channel.adminId,
      isInvited: true
    })
  }
  $q.notify({
    type: 'info',
    icon: 'mail',
    message: t('layout.notify.invited', { user: invitedBy, channel: channel.channelName })
  })
}

// Nacitanie zoznamu kanalov zo servera
async function fetchChannels() {
  try {
    const response = await api.get('/channels')
    store.channels = response.data.map(ch => ({
      id: ch.id,
      name: ch.channelName,
      type: ch.isPrivate ? 'private' : 'public',
      adminId: ch.adminId,
      isInvited: Boolean(ch.isInvited) // neprecitana pozvanka prezije reload aj offline
    }))

    // Ak aktualny kanal uz neexistuje (napr. ban/revoke/delete pocas offline), prepneme na prvy dostupny
    const currentStillExists = store.channels.some(
      c => Number(c.id) === Number(store.currentChannel?.id)
    )
    if (!currentStillExists) {
      store.currentChannel = store.channels[0] || {}
    }
  } catch (error) {
    console.error('Failed to load channels:', error)
  }
}

function joinAllChannelsFromLayout() {
  store.channels.forEach((ch) => {
    if (ch.id) socket.emit('joinChannel', ch.id)
  })
}

// Nacitanie kanalov pri spusteni
onMounted(async () => {
  socket.on('channel:invited', onChannelInvited)
  socket.on('channel:banned', onChannelBanned)
  socket.on('channel:revoked', onChannelRevoked)
  socket.on('channel:membersChanged', onMembersChanged)
  socket.on('connect', identify)
  socket.on('presence:all', onPresenceAll)
  socket.on('presence:update', onPresenceUpdate)
  socket.on('channel:deleted', onChannelDeleted)

  // Spojenie sa otvara az po prihlaseni (token sa posiela v handshake)
  if (socket.connected) identify()
  else socket.connect()

  navigator.serviceWorker?.addEventListener('message', onServiceWorkerMessage)

  await fetchChannels()

  // Opened from a notification while the app was closed (/?channel=<id>)
  if (route.query.channel) {
    selectChannelById(route.query.channel)
    router.replace({ query: {} })
  }
})

function onServiceWorkerMessage(event) {
  if (event.data?.type === 'open-channel') selectChannelById(event.data.channelId)
}

onUnmounted(() => {
  navigator.serviceWorker?.removeEventListener('message', onServiceWorkerMessage)
  socket.off('connect', identify)
  socket.off('presence:all', onPresenceAll)
  socket.off('presence:update', onPresenceUpdate)
  socket.off('channel:deleted', onChannelDeleted)
  socket.off('channel:invited', onChannelInvited)
  socket.off('channel:banned', onChannelBanned)
  socket.off('channel:revoked', onChannelRevoked)
  socket.off('channel:membersChanged', onMembersChanged)
})

// Zoznam clenov sa nacita pri zmene kanala, otvoreni panela a prikaze /list
watch(
  () => [store.currentChannel?.name, store.ui.rightDrawerOpen, store.ui.membersRefresh],
  () => loadChannelUsers(store.currentChannel?.name),
  { immediate: true }
)

// Ulozenie stavu pre notifikacie
watch(
  () => store.settings.notifyOnlyMentions,
  (v) => localStorage.setItem('notify_only_mentions', String(v))
)

// Pri navrate z offline stavu nacitame zoznam kanalov (vratane novych pozvanok)
watch(
  () => store.currentUser.status,
  async (newStatus, oldStatus) => {
    if (oldStatus === 'offline' && newStatus !== 'offline') {
      await fetchChannels()
      joinAllChannelsFromLayout()
    }
  }
)

// Pripojenie do kanala cez API
async function handleAddChannel(channel) {
  try {
    const message = await joinChannel(channel.name, channel.isPrivate)
    $q.notify({ type: 'positive', message })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.response?.data?.message || (error.response ? null : error.message) || t('layout.notify.createFailed'),
    })
  }
}

// Nacitanie pouzivatelov pre aktualny kanal
async function loadChannelUsers(channelName) {
  if (!channelName) {
    channelUsers.value = []
    return
  }
  try {
    const response = await api.get(`/channels/${encodeURIComponent(channelName)}/users`)
    channelUsers.value = response.data.map(user => ({
      id: user.id,
      nick: user.nickname,
      isAdmin: user.id === store.currentChannel.adminId
    }))
  } catch (error) {
    console.error('Failed to load channel members:', error)
    channelUsers.value = []
  }
}

// Opustenie kanala
async function leaveChannel(channel) {
  try {
    const response = await api.post('/channels/cancel', { channelName: channel.name })
    removeChannel(c => c.name === channel.name)
    $q.notify({ type: 'positive', message: response.data?.message || t('layout.notify.left', { channel: channel.name }) })
  } catch (error) {
    $q.notify({ type: 'negative', message: error.response?.data?.message || t('layout.notify.leaveFailed') })
  }
}

// Zrusenie kanala spravcom (rovnako ako prikaz /quit)
async function deleteChannel(channel) {
  try {
    const response = await api.post('/channels/quit', { channelName: channel.name })
    removeChannel(c => c.name === channel.name)
    $q.notify({ type: 'positive', message: response.data?.message })
  } catch (error) {
    $q.notify({ type: 'negative', message: error.response?.data?.message || t('layout.notify.deleteFailed') })
  }
}

// Zobrazovanie stavov pre UI
function toggleLeftDrawer() { leftDrawerOpen.value = !leftDrawerOpen.value }
function toggleRightDrawer() { store.ui.rightDrawerOpen = !store.ui.rightDrawerOpen }

const statusColor = computed(() => {
  if (store.currentUser.status === 'online') return 'positive'
  if (store.currentUser.status === 'dnd') return 'negative'
  return 'grey'
})

function setStatus(status) {
  store.currentUser.status = status
  localStorage.setItem('user_status', status)
  socket.emit('setStatus', status)
}

const sortedChannels = computed(() => {
  return [...store.channels].sort((a, b) => {
    if (a.isInvited === b.isInvited) return 0
    return a.isInvited ? -1 : 1
  })
})

async function logout() {
  try {
    await authStore.logout()
  } catch (error) {
    console.error('Failed to log out:', error)
  } finally {
    router.push({ name: 'login' })
  }
}

async function enableNotifications() {
  if (!('Notification' in window)) {
    $q.notify({ type: 'negative', message: t('layout.notify.notificationsUnsupported') })
    return
  }
  const result = await Notification.requestPermission()
  $q.notify({
    type: result === 'granted' ? 'positive' : 'warning',
    message: result === 'granted' ? t('layout.notify.notificationsOn') : t('layout.notify.notificationsOff'),
  })
}
</script>
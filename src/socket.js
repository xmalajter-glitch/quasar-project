import { io } from 'socket.io-client'
import { API_URL } from './boot/axios'

// Jedine WebSocket spojenie aplikacie. Pripaja sa az po prihlaseni (MainLayout),
// token sa cita pri kazdom (znovu)pripojeni, takze po zmene pouzivatela sa pouzije novy.
export const socket = io(API_URL, {
  autoConnect: false,
  auth: (cb) => cb({ token: localStorage.getItem('auth_token') }),
})

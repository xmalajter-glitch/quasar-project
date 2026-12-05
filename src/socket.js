import { io } from 'socket.io-client'
import { API_URL } from './boot/axios'

// Jedine WebSocket spojenie aplikacie. Pripaja sa az po prihlaseni (MainLayout),
// token sa cita pri kazdom (znovu)pripojeni, takze po zmene pouzivatela sa pouzije novy.
// Stav posielame hned pri pripojeni - offline pouzivatel sa nepripoji do miestnosti kanalov.
export const socket = io(API_URL, {
  autoConnect: false,
  auth: (cb) =>
    cb({
      token: localStorage.getItem('auth_token'),
      status: localStorage.getItem('user_status') || 'online',
    }),
})

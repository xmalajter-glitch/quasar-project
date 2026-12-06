import { boot } from 'quasar/wrappers'
import axios, { AxiosInstance } from 'axios'

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $axios: AxiosInstance
    $api: AxiosInstance
  }
}

// Adresa backendu: QCLI_API_URL z .env (napr. QCLI_API_URL=http://192.168.1.10:3333), inak localhost
export const API_URL: string = import.meta.env.QCLI_API_URL || 'http://localhost:3333'

const api = axios.create({ baseURL: `${API_URL}/api/v1` })

export default boot(({ app, router }: any) => {
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  // Expired or unknown token: drop the session and reload on the login page
  api.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 401 && localStorage.getItem('auth_token')) {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
      window.location.assign(router.resolve({ name: 'login' }).href)
    }
    return Promise.reject(error)
  })

  app.config.globalProperties.$axios = axios
  app.config.globalProperties.$api = api
})

export { api }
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

export default boot(({ app }: any) => {
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  app.config.globalProperties.$axios = axios
  app.config.globalProperties.$api = api
})

export { api }
import axios from 'axios'

const BASE_URL = '/api/v1'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
})

// Response interceptor – unwrap the { status, data, message } envelope
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const msg =
      error.response?.data?.message ||
      error.response?.data?.detail ||
      error.message ||
      'Unknown error'
    return Promise.reject(new Error(msg))
  },
)

// ── Health ────────────────────────────────────────────────────────────────────
export const fetchHealth = () => api.get('/health')

// ── Training ─────────────────────────────────────────────────────────────────
export const startTraining = (epochs = 10, datasetFilename = null) => {
  const form = new FormData()
  form.append('epochs', epochs)
  if (datasetFilename) form.append('dataset_filename', datasetFilename)
  return axios.post(`${BASE_URL}/train`, form).then((r) => r.data)
}

export const uploadAndTrain = (file, epochs = 10) => {
  const form = new FormData()
  form.append('file', file)
  form.append('epochs', epochs)
  return axios
    .post(`${BASE_URL}/train/upload`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data)
}

export const fetchTrainingStatus = () => api.get('/train/status')

// ── Prediction ────────────────────────────────────────────────────────────────
export const predictSingle = (payload) => api.post('/predict', payload)
export const predictBatch = (records) => api.post('/predict/batch', { records })
export const fetchFeatureImportance = () => api.get('/predict/feature-importance')

// ── Forecast ──────────────────────────────────────────────────────────────────
export const fetchForecast = (city, days = 7, modelName = null) => {
  const params = { city, days }
  if (modelName) params.model_name = modelName
  return api.get('/forecast', { params })
}

export const fetchModelMetrics = () => api.get('/forecast/model-metrics')

// ── Grid Health ───────────────────────────────────────────────────────────────
export const fetchGridHealth = (city, timeRange = '24h') =>
  api.get('/grid/health', { params: { city, time_range: timeRange } })

// ── SDG 7 ─────────────────────────────────────────────────────────────────────
export const fetchSDGScore = (city) => api.get('/sdg/score', { params: { city } })
export const fetchSDGAll = () => api.get('/sdg/all')

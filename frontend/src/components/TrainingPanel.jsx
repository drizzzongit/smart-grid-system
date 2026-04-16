import React, { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, Play, RefreshCw, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { uploadAndTrain, startTraining, fetchTrainingStatus } from '../api/client.js'
import clsx from 'clsx'

export default function TrainingPanel() {
  const qc = useQueryClient()
  const fileRef = useRef(null)
  const [file, setFile] = useState(null)
  const [epochs, setEpochs] = useState(10)
  const [pollEnabled, setPollEnabled] = useState(false)

  // Poll training status while running
  const { data: statusData } = useQuery({
    queryKey: ['training-status'],
    queryFn: fetchTrainingStatus,
    refetchInterval: pollEnabled ? 3000 : false,
    onSuccess: (d) => {
      if (d?.data?.status === 'completed' || d?.data?.status === 'failed') {
        setPollEnabled(false)
        qc.invalidateQueries()
      }
    },
  })

  const state = statusData?.data

  const uploadMutation = useMutation({
    mutationFn: () => uploadAndTrain(file, epochs),
    onSuccess: () => setPollEnabled(true),
    onError: () => setPollEnabled(false),
  })

  const trainMutation = useMutation({
    mutationFn: () => startTraining(epochs),
    onSuccess: () => setPollEnabled(true),
    onError: () => setPollEnabled(false),
  })

  const isRunning = state?.status === 'running'

  const statusColor = {
    idle: 'text-gray-400',
    running: 'text-yellow-400',
    completed: 'text-brand-400',
    failed: 'text-red-400',
  }[state?.status] || 'text-gray-400'

  return (
    <div className="card space-y-4">
      <h2 className="section-title">Model Training</h2>

      {/* File upload */}
      <div>
        <p className="label mb-2">Upload Dataset (CSV / Excel)</p>
        <div
          className={clsx(
            'border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors',
            file ? 'border-brand-600 bg-brand-900/10' : 'border-gray-700 hover:border-gray-600',
          )}
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="w-7 h-7 mx-auto text-gray-500 mb-2" />
          {file ? (
            <p className="text-sm text-brand-400 font-medium">{file.name}</p>
          ) : (
            <p className="text-sm text-gray-500">
              Click to select or drag & drop<br />
              <span className="text-xs">CSV or Excel — place in backend/data/raw/ for existing files</span>
            </p>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>
      </div>

      {/* Epochs */}
      <div>
        <p className="label mb-2">LSTM Epochs: <span className="text-white">{epochs}</span></p>
        <input
          type="range" min={3} max={50} step={1}
          value={epochs}
          onChange={(e) => setEpochs(Number(e.target.value))}
          className="w-full accent-brand-600"
        />
        <div className="flex justify-between text-xs text-gray-600 mt-1">
          <span>3 (fast)</span><span>50 (thorough)</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {file ? (
          <button
            className="btn-primary flex items-center gap-2 flex-1 justify-center"
            onClick={() => uploadMutation.mutate()}
            disabled={isRunning || uploadMutation.isPending}
          >
            {isRunning || uploadMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            Upload & Train
          </button>
        ) : (
          <button
            className="btn-primary flex items-center gap-2 flex-1 justify-center"
            onClick={() => trainMutation.mutate()}
            disabled={isRunning || trainMutation.isPending}
          >
            {isRunning || trainMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            Train (existing dataset)
          </button>
        )}
        <button
          className="btn-secondary flex items-center gap-2"
          onClick={() => qc.invalidateQueries(['training-status'])}
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Status */}
      {state && (
        <div className={clsx('rounded-lg p-3 bg-gray-800 text-sm space-y-2')}>
          <div className="flex items-center gap-2">
            {state.status === 'running' && <Loader2 className="w-4 h-4 animate-spin text-yellow-400" />}
            {state.status === 'completed' && <CheckCircle className="w-4 h-4 text-brand-400" />}
            {state.status === 'failed' && <AlertCircle className="w-4 h-4 text-red-400" />}
            <span className={clsx('font-semibold capitalize', statusColor)}>{state.status}</span>
          </div>
          <p className="text-gray-400 text-xs">{state.message}</p>
          {state.status === 'running' && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Progress</span><span>{state.progress}%</span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all duration-500"
                  style={{ width: `${state.progress}%` }}
                />
              </div>
            </div>
          )}
          {state.status === 'completed' && state.best_model && (
            <p className="text-xs text-brand-400 font-medium">
              ✅ Best model: <span className="uppercase">{state.best_model}</span>
            </p>
          )}
          {state.status === 'failed' && state.error && (
            <p className="text-xs text-red-400">{state.error}</p>
          )}
        </div>
      )}

      {uploadMutation.isError && (
        <p className="text-xs text-red-400">{uploadMutation.error?.message}</p>
      )}
      {trainMutation.isError && (
        <p className="text-xs text-red-400">{trainMutation.error?.message}</p>
      )}
    </div>
  )
}

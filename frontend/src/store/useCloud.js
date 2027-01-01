// How the account sync is doing (lib/cloud-sync.ts), for Settings to show. Not saved.
import { create } from 'zustand'

export const useCloud = create(() => ({ status: '', at: 0 }))

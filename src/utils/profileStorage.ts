/**
 * Profile Storage Utility
 * Manages the "Master Profile" in browser LocalStorage.
 */

const STORAGE_KEY_MASTER_PROFILE = 'cv_master_profile'

export interface MasterProfileData {
    content: string
    lastUpdated: number
}

/**
 * Saves the Master Profile text to LocalStorage
 */
export function saveMasterProfile(content: string): void {
    const data: MasterProfileData = {
        content,
        lastUpdated: Date.now()
    }
    localStorage.setItem(STORAGE_KEY_MASTER_PROFILE, JSON.stringify(data))
}

/**
 * Retrieves the Master Profile from LocalStorage
 */
export function getMasterProfile(): MasterProfileData | null {
    const data = localStorage.getItem(STORAGE_KEY_MASTER_PROFILE)
    if (!data) return null
    try {
        return JSON.parse(data) as MasterProfileData
    } catch (e) {
        console.error('Error parsing master profile', e)
        return null
    }
}

/**
 * Checks if a Master Profile exists
 */
export function hasMasterProfile(): boolean {
    return !!localStorage.getItem(STORAGE_KEY_MASTER_PROFILE)
}

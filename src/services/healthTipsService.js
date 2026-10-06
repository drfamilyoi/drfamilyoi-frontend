import { supabase } from './supabase'

export const DAILY_TIP_BUCKET = 'daily-tip-images'
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
])

function requireNoError(error) {
  if (error) throw error
}

function imagePathFromUrl(url) {
  if (!url) return null
  const marker = `/storage/v1/object/public/${DAILY_TIP_BUCKET}/`
  const markerIndex = url.indexOf(marker)
  if (markerIndex < 0) return null
  return decodeURIComponent(url.slice(markerIndex + marker.length).split('?')[0])
}

export function validateTipImage(file) {
  if (!file) return
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Ảnh phải có định dạng JPG, PNG, WEBP hoặc GIF.')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Ảnh không được lớn hơn 5 MB.')
  }
}

async function uploadTipImage(file) {
  validateTipImage(file)
  const { data: authData, error: authError } = await supabase.auth.getUser()
  requireNoError(authError)
  const userId = authData.user?.id
  if (!userId) throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')

  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const fileName = `${crypto.randomUUID()}.${extension}`
  const path = `${userId}/${fileName}`
  const { error } = await supabase.storage
    .from(DAILY_TIP_BUCKET)
    .upload(path, file, { cacheControl: '3600', upsert: false })
  requireNoError(error)

  return {
    path,
    publicUrl: supabase.storage.from(DAILY_TIP_BUCKET).getPublicUrl(path).data.publicUrl,
  }
}

async function removeManagedImage(url) {
  const path = imagePathFromUrl(url)
  if (!path) return
  const { error } = await supabase.storage.from(DAILY_TIP_BUCKET).remove([path])
  requireNoError(error)
}

export async function listDailyTips() {
  const { data, error } = await supabase
    .from('daily_tips')
    .select('id,title,content,image_url,is_active,created_at,updated_at')
    .order('created_at', { ascending: false })
  requireNoError(error)
  return data || []
}

export async function createDailyTip({ title, content, isActive, imageFile }) {
  let uploaded = null
  try {
    if (imageFile) uploaded = await uploadTipImage(imageFile)
    const { data, error } = await supabase
      .from('daily_tips')
      .insert({
        title: title.trim(),
        content: content.trim(),
        image_url: uploaded?.publicUrl || null,
        is_active: isActive,
      })
      .select('id,title,content,image_url,is_active,created_at,updated_at')
      .single()
    requireNoError(error)
    return data
  } catch (error) {
    if (uploaded) await removeManagedImage(uploaded.publicUrl).catch(() => {})
    throw error
  }
}

export async function updateDailyTip(
  id,
  { title, content, isActive, imageFile, currentImageUrl, removeImage },
) {
  let uploaded = null
  try {
    if (imageFile) uploaded = await uploadTipImage(imageFile)
    const nextImageUrl = uploaded?.publicUrl || (removeImage ? null : currentImageUrl || null)
    const { data, error } = await supabase
      .from('daily_tips')
      .update({
        title: title.trim(),
        content: content.trim(),
        image_url: nextImageUrl,
        is_active: isActive,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id,title,content,image_url,is_active,created_at,updated_at')
      .single()
    requireNoError(error)

    if ((uploaded || removeImage) && currentImageUrl && currentImageUrl !== nextImageUrl) {
      await removeManagedImage(currentImageUrl).catch(() => {})
    }
    return data
  } catch (error) {
    if (uploaded) await removeManagedImage(uploaded.publicUrl).catch(() => {})
    throw error
  }
}

export async function setDailyTipActive(id, isActive) {
  const { data, error } = await supabase
    .from('daily_tips')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id,title,content,image_url,is_active,created_at,updated_at')
    .single()
  requireNoError(error)
  return data
}

export async function deleteDailyTip(tip) {
  const { error } = await supabase.from('daily_tips').delete().eq('id', tip.id)
  requireNoError(error)
  await removeManagedImage(tip.image_url).catch(() => {})
}

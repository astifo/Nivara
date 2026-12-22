const enc=new TextEncoder()
export const encode=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)))
export const decode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0))
export const digest=async value=>encode(await crypto.subtle.digest('SHA-256',enc.encode(value)))
const wrappingKey=value=>crypto.subtle.importKey('raw',decode(value),'AES-GCM',false,['encrypt','decrypt'])

export async function wrap(key,seed){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},await wrappingKey(key),enc.encode(seed))
  return encode(iv)+'.'+encode(ciphertext)
}
export async function unwrap(key,wrapped){
  const [iv,data]=wrapped.split('.')
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},await wrappingKey(key),decode(data)))
}

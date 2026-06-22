/**
 * set-admin.js
 * Script to set a user as admin via Firebase REST API
 * Usage: node set-admin.js
 */

const https = require('https')
const readline = require('readline')

const API_KEY = 'AIzaSyDaMAlVTVk-NaVLe7W2xpUf0zHmPjF8Jlw'
const PROJECT_ID = 'hkwcheck-f2dfd'
const TARGET_EMAIL = 'xzrubik@gmail.com'

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const ask = (q) => new Promise(res => rl.question(q, res))

function post(url, data) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(data)
    const options = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }
    const urlObj = new URL(url)
    options.hostname = urlObj.hostname
    options.path = urlObj.pathname + urlObj.search

    const req = https.request(options, (res) => {
      let d = ''
      res.on('data', c => d += c)
      res.on('end', () => resolve(JSON.parse(d)))
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

function patch(url, data, token) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(data)
    const urlObj = new URL(url)
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        'Authorization': `Bearer ${token}`
      }
    }
    const req = https.request(options, (res) => {
      let d = ''
      res.on('data', c => d += c)
      res.on('end', () => resolve(JSON.parse(d)))
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

async function main() {
  console.log('\n🔐 HKW Check — Admin Role Setup')
  console.log(`Target email: ${TARGET_EMAIL}\n`)

  const password = await ask('กรุณาใส่รหัสผ่านของบัญชี xzrubik@gmail.com: ')
  rl.close()

  console.log('\n⏳ กำลังเข้าสู่ระบบ Firebase...')

  // Step 1: Sign in to get ID token
  const signInUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`
  const signInRes = await post(signInUrl, {
    email: TARGET_EMAIL,
    password,
    returnSecureToken: true
  })

  if (signInRes.error) {
    console.error('❌ เข้าสู่ระบบไม่สำเร็จ:', signInRes.error.message)
    process.exit(1)
  }

  const idToken = signInRes.idToken
  const uid = signInRes.localId
  console.log(`✅ เข้าสู่ระบบสำเร็จ (UID: ${uid})`)

  // Step 2: Update Firestore document via REST API
  console.log('\n⏳ กำลังอัปเดต Role เป็น admin...')
  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=role&updateMask.fieldPaths=email`

  const firestoreRes = await patch(firestoreUrl, {
    fields: {
      role: { stringValue: 'admin' },
      email: { stringValue: TARGET_EMAIL }
    }
  }, idToken)

  if (firestoreRes.error) {
    console.error('❌ อัปเดตฐานข้อมูลไม่สำเร็จ:', firestoreRes.error.message)
    
    // If document doesn't exist, try creating it
    console.log('\n⏳ พยายามสร้าง document ใหม่...')
    const createUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users?documentId=${uid}`
    const createRes = await post(createUrl.replace('?', '?'), {
      fields: {
        uid: { stringValue: uid },
        email: { stringValue: TARGET_EMAIL },
        role: { stringValue: 'admin' },
        pdpaAccepted: { booleanValue: true },
        createdAt: { stringValue: new Date().toISOString() }
      }
    })
    if (createRes.error) {
      console.error('❌ สร้าง document ไม่สำเร็จ:', createRes.error.message)
      console.log('\n💡 วิธีอื่น: ไปที่ Firebase Console > Firestore > users > ' + uid + ' > แก้ field "role" เป็น "admin" ด้วยตัวเอง')
      process.exit(1)
    }
    console.log('✅ สร้าง document ใหม่สำเร็จ!')
  } else {
    console.log('✅ อัปเดต Role เป็น "admin" สำเร็จ!')
  }

  console.log('\n🎉 เสร็จสิ้น! ตอนนี้สามารถเข้าหน้า /admin ด้วยบัญชี xzrubik@gmail.com ได้แล้ว\n')
}

main().catch(err => {
  console.error('Error:', err)
  process.exit(1)
})

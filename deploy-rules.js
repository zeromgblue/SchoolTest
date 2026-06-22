/**
 * deploy-rules.js
 * Deploy Firestore Security Rules via Firebase REST API
 * Usage: node deploy-rules.js
 */

const https = require('https')
const fs = require('fs')
const readline = require('readline')

const API_KEY = 'AIzaSyDaMAlVTVk-NaVLe7W2xpUf0zHmPjF8Jlw'
const PROJECT_ID = 'hkwcheck-f2dfd'
const ADMIN_EMAIL = 'xzrubik@gmail.com'

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const ask = (q) => new Promise(res => rl.question(q, res))

function httpsRequest(method, url, data, token) {
  return new Promise((resolve, reject) => {
    const body = data ? JSON.stringify(data) : null
    const urlObj = new URL(url)
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...(body && { 'Content-Length': Buffer.byteLength(body) })
      }
    }
    const req = https.request(options, (res) => {
      let d = ''
      res.on('data', c => d += c)
      res.on('end', () => {
        try { resolve(JSON.parse(d)) } catch { resolve(d) }
      })
    })
    req.on('error', reject)
    if (body) req.write(body)
    req.end()
  })
}

async function main() {
  console.log('\n🔐 HKW Check — Deploy Firestore Security Rules')
  console.log(`Project: ${PROJECT_ID}\n`)

  const password = await ask(`กรุณาใส่รหัสผ่านของ ${ADMIN_EMAIL}: `)
  rl.close()

  // Sign in
  console.log('\n⏳ กำลังเข้าสู่ระบบ...')
  const signInRes = await httpsRequest('POST',
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: ADMIN_EMAIL, password, returnSecureToken: true }
  )

  if (signInRes.error) {
    console.error('❌ เข้าสู่ระบบไม่สำเร็จ:', signInRes.error.message)
    process.exit(1)
  }

  const idToken = signInRes.idToken
  console.log('✅ เข้าสู่ระบบสำเร็จ!')

  // Read rules file
  const rulesContent = fs.readFileSync('./firestore.rules', 'utf8')
  console.log('\n⏳ กำลัง Deploy Security Rules...')

  // Deploy rules via Firebase Management API
  const releaseRes = await httpsRequest('PATCH',
    `https://firebaserules.googleapis.com/v1/projects/${PROJECT_ID}/rulesets`,
    {
      source: {
        files: [{
          name: 'firestore.rules',
          content: rulesContent
        }]
      }
    },
    idToken
  )

  if (releaseRes.error) {
    console.error('❌ Deploy ไม่สำเร็จ:', JSON.stringify(releaseRes.error, null, 2))
    console.log('\n💡 วิธีทางเลือก: Deploy ผ่าน Firebase Console')
    console.log('   1. ไปที่ https://console.firebase.google.com/project/hkwcheck-f2dfd/firestore/rules')
    console.log('   2. คัดลอกเนื้อหาจากไฟล์ firestore.rules')
    console.log('   3. วางลงในช่อง rules แล้วกด "Publish"')
    process.exit(1)
  }

  console.log('✅ Deploy Security Rules สำเร็จ!')
  console.log('\n🎉 ตอนนี้ระบบมีการป้องกันข้อมูลด้วย Security Rules แล้วครับ\n')
}

main().catch(err => {
  console.error('Error:', err)
  process.exit(1)
})

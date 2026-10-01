// G-TEC courses beyond eLessons: student levels (Class 1-12 or a qualification), programmes, course of interest, website.
import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { pool, withTenant, type Claims } from '../src/lib/db.ts'
import { splitLevel } from '../src/lib/levels.ts'
import { addLead, as, denied, ensureSeed, one, owner, workerPool } from './helpers.ts'

let A: Claims, B: Claims, HQ: Claims, orgId: string
before(async () => {
  await ensureSeed()
  orgId = (await one('select id from orgs')).id
  A = await as('EKM-07', 'admin'); B = await as('KKD-03', 'admin'); HQ = await as('', 'hqadmin')
})
after(async () => { await pool.end(); await workerPool.end(); await owner.end() })

describe('G-TEC courses', () => {
  test('levels: school classes 1-12 and post-school qualifications', () => {
    assert.deepEqual(splitLevel('10'), { grade: '10' }); assert.deepEqual(splitLevel('Class 5'), { grade: '5' })
    assert.deepEqual(splitLevel('12th'), { grade: '12' }); assert.deepEqual(splitLevel('Grade 9'), { grade: '9' })
    assert.deepEqual(splitLevel('degree'), { qualification: 'Degree' }); assert.deepEqual(splitLevel('Working professional'), { qualification: 'Working professional' })
    assert.deepEqual(splitLevel('13'), {}); assert.deepEqual(splitLevel('B.Tech 2nd year'), {}); assert.deepEqual(splitLevel(undefined), {})
  })

  test('the gate stores a school class or a qualification, never both', async () => {
    const { lead_id } = await addLead(A, { phone: '9847009101', name: 'Level Test', students: [{ name: 'Adult', grade: 'Degree' }, { name: 'Young', grade: '5' }, { name: 'Senior', grade: '12', stream: 'PCMB' }] })
    const s = Object.fromEntries((await owner.query('select name, grade, qualification, stream from students where lead_id = $1', [lead_id])).rows.map((r) => [r.name, r]))
    assert.deepEqual([s.Adult.grade, s.Adult.qualification], [null, 'Degree'])
    assert.deepEqual([s.Young.grade, s.Young.qualification], [5, null])
    assert.deepEqual([s.Senior.grade, s.Senior.stream], [12, 'PCMB'])
    await assert.rejects(owner.query("update students set grade = 5, qualification = 'Degree' where lead_id = $1", [lead_id]), /students_one_level/)
  })

  test('students take age and gender; out-of-range values are dropped, not rejected', async () => {
    const { lead_id } = await addLead(A, { phone: '9847009103', name: 'Age Test', student_name: 'Kid', grade: '8', age: 13, gender: 'female', board: 'CBSE' })
    const s = await one('select age, gender, board from students where lead_id = $1', [lead_id])
    assert.deepEqual([s.age, s.gender, s.board], [13, 'Female', 'CBSE'])
    const { lead_id: l2 } = await addLead(A, { phone: '9847009104', name: 'Bad Age', students: [{ name: 'X', age: '150', gender: 'unknown' }] })
    const x = await one('select age, gender from students where lead_id = $1', [l2])
    assert.deepEqual([x.age, x.gender], [null, null])
    await withTenant(A, (db) => db.query("select app.add_student($1, 'Y', 5, null, null, null, '{}', null, 10, 'Male')", [l2]))
    assert.deepEqual(await one("select age, gender from students where lead_id = $1 and name = 'Y'", [l2]), { age: 10, gender: 'Male' })
  })

  test('course and students can be changed any time; typed courses are kept as typed', async () => {
    const { lead_id } = await addLead(A, { phone: '9847009105', name: 'Edit Later', students: [{ name: 'Kid', grade: '6' }] })
    const item = await one("select name from catalogue_items where is_active limit 1")
    await withTenant(A, (db) => db.query('select app.set_lead_course($1, $2)', [lead_id, item.name.toUpperCase()]))
    let l = await one('select course_item_id, custom from leads where id = $1', [lead_id])
    assert.ok(l.course_item_id); assert.equal(l.custom.course_interest, undefined)
    await withTenant(A, (db) => db.query('select app.set_lead_course($1, $2)', [lead_id, '  Spoken English ']))
    l = await one('select course_item_id, custom from leads where id = $1', [lead_id])
    assert.deepEqual([l.course_item_id, l.custom.course_interest], [null, 'Spoken English'])
    const st = await one('select id from students where lead_id = $1', [lead_id])
    await withTenant(A, (db) => db.query("select app.update_student($1, 'Kid R', 11, 'PCMB', 'GHS', 'CBSE', null, 16, 'Male')", [st.id]))
    assert.deepEqual(await one('select name, grade, stream, age, gender from students where id = $1', [st.id]), { name: 'Kid R', grade: 11, stream: 'PCMB', age: 16, gender: 'Male' })
    await denied(withTenant(B, (db) => db.query("select app.update_student($1, 'X', 5, null, null, null, null, null, null)", [st.id])))
  })

  test('add_student takes a qualification', async () => {
    const { lead_id } = await addLead(A, { phone: '9847009102', name: 'Add Student' })
    await withTenant(A, (db) => db.query("select app.add_student($1, $2, null, null, 'Some College', null, '{}', 'Diploma')", [lead_id, 'Learner']))
    const s = await one('select grade, qualification, school from students where lead_id = $1', [lead_id])
    assert.deepEqual([s.grade, s.qualification, s.school], [null, 'Diploma', 'Some College'])
  })

  test('catalogue: any programme; eLessons fields optional; existing rules still hold', async () => {
    const tally = (await one("insert into catalogue_items (org_id, programme, name, duration) values ($1, 'Computer courses', 'Tally Prime', '3 months') returning id", [orgId])).id
    assert.ok(tally)
    await assert.rejects(owner.query("insert into catalogue_items (org_id, programme, name, plan) values ($1, 'eLessons', 'Bad', 'single_subject')", [orgId]), /check/)
    await assert.rejects(owner.query("insert into catalogue_items (org_id, programme, name) values ($1, '  ', 'Blank programme')", [orgId]), /catalogue_programme_check/)
  })

  test('course of interest: set through the gate, only from this org, visible in lead_list', async () => {
    const course = (await one("select id from catalogue_items where name = 'Tally Prime'")).id
    const { lead_id } = await addLead(A, { phone: '9847009103', name: 'Wants Tally', course_item_id: course })
    assert.equal((await withTenant(A, (db) => db.query('select course_item_id from lead_list where id = $1', [lead_id]))).rows[0].course_item_id, course)
    const { lead_id: other } = await addLead(A, { phone: '9847009104', name: 'Unknown Course', course_item_id: '00000000-0000-0000-0000-000000000000' })
    assert.equal((await one('select course_item_id from leads where id = $1', [other])).course_item_id, null)
    const again = await addLead(A, { phone: '9847009103', name: 'Wants Tally', course_item_id: 'not-a-uuid' })
    assert.equal(again.outcome, 'duplicate'); assert.equal((await one('select course_item_id from leads where id = $1', [lead_id])).course_item_id, course, 'a bad value never clears it')
  })

  test('website setting: saved by HQ, cleared by empty string, must be http(s)', async () => {
    await withTenant(HQ, (db) => db.query('select app.update_lead_config($1)', [JSON.stringify({ website_url: 'https://gtec.example' })]))
    assert.equal((await one('select website_url from orgs')).website_url, 'https://gtec.example')
    await withTenant(HQ, (db) => db.query('select app.update_lead_config($1)', [JSON.stringify({ calling_start: '09:00' })]))
    assert.equal((await one('select website_url from orgs')).website_url, 'https://gtec.example', 'other settings leave it alone')
    await assert.rejects(withTenant(HQ, (db) => db.query('select app.update_lead_config($1)', [JSON.stringify({ website_url: 'javascript:alert(1)' })])), /check/)
    await withTenant(HQ, (db) => db.query('select app.update_lead_config($1)', [JSON.stringify({ website_url: '' })]))
    assert.equal((await one('select website_url from orgs')).website_url, null)
  })
})

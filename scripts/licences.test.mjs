import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allowed, checkLicences, licenceOf } from './licences.mjs'

test('each package that an app installs with Spline has an allowed licence', () => {
  const { problems, count } = checkLicences()
  assert.deepEqual(problems, [])
  assert.ok(count > 7, `the check read the tree (${count} packages)`)
})

test('an SPDX expression is allowed when one choice has only allowed licences', () => {
  assert.equal(allowed('MIT'), true)
  assert.equal(allowed('(MIT OR GPL-3.0)'), true)
  assert.equal(allowed('MIT AND Apache-2.0'), true)
  assert.equal(allowed('GPL-3.0'), false)
  assert.equal(allowed('MIT AND GPL-3.0'), false)
  assert.equal(allowed('EPL-2.0'), false)
})

test('the licence of a manifest reads the old shapes too', () => {
  assert.equal(licenceOf({ license: 'ISC' }), 'ISC')
  assert.equal(licenceOf({ license: { type: 'MIT' } }), 'MIT')
  assert.equal(
    licenceOf({ licenses: [{ type: 'MIT' }, { type: 'Apache-2.0' }] }),
    'MIT OR Apache-2.0',
  )
  assert.equal(licenceOf({}), 'UNKNOWN')
})

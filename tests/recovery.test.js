import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'

test('recovery is limited to interrupted valid questions', async () => {
  let factory
  const context = { window: { __ModuleLoader__: { load(value) { factory = value.factory } } } }
  const code = (await readFile(new URL('../lib/client.js', import.meta.url), 'utf8')).replace('function questionsFor(', 'globalThis.questionsFor = function questionsFor(')
  runInNewContext(code, context); factory(() => ({}))
  const questions = [{ id: 'choice', question: 'Choose?', options: [{ label: 'A' }, { label: 'B' }], multi_select: true }]
  const block = { error: { code: 'TOOL_OUTCOME_UNKNOWN' }, call: { argsRaw: JSON.stringify({ questions }) } }
  for (const code of ['TOOL_OUTCOME_UNKNOWN', 'TOOL_NOT_STARTED', 'ASK_ABORTED']) {
    assert.equal(context.questionsFor({ ...block, error: { code } })[0].id, 'choice')
  }
  assert.equal(context.questionsFor({ ...block, error: { code: 'ASK_CANCELLED' } }), null)
  assert.equal(context.questionsFor({ ...block, error: undefined }), null)
  assert.equal(context.questionsFor({ ...block, call: { argsRaw: '{' } }), null)
  assert.equal(context.questionsFor({ ...block, call: { argsRaw: 'null' } }), null)
  assert.equal(context.questionsFor({ ...block, call: { argsRaw: JSON.stringify({ questions: [...questions, ...questions] }) } }), null)
})

test('registration delegates normal calls and routes recovered answers to the originating session', async () => {
  let factory, replacement, send, session
  let conversationAvailable = true
  const original = { options: { key: 'ask_user_question' }, component: function Official() {} }
  const context = { window: { __ModuleLoader__: { load(value) { factory = value.factory } } } }
  runInNewContext(await readFile(new URL('../lib/client.js', import.meta.url), 'utf8'), context)
  const plugin = factory(() => ({ createElement: (component, props) => ({ component, props }) }))
  const ctx = {
    slots: { inject(name, callback) { callback() }, entries: () => [original], register(options, component) { replacement = component; send = options.inject('original-session').send; return () => {} } },
    sessions: { scope(id) {
      session = id
      return {
        get conversation() { throw new Error('cannot get property "conversation" without inject') },
        get(name) {
          assert.equal(name, 'conversation')
          return conversationAvailable ? { send: async text => text } : undefined
        },
      }
    } },
  }
  plugin.apply(ctx)
  const props = {
    sessionId: 'original-session', callId: 'a',
    block: {
      error: { code: 'TOOL_OUTCOME_UNKNOWN' },
      call: { argsRaw: JSON.stringify({ questions: [{ id: 'choice', question: 'Choose?' }] }) },
    },
  }
  const render = (block, view) => replacement({
    ...props, block, useProjection(name, select) {
      assert.equal(name, 'userQuestions')
      return select(view)
    },
  })
  assert.equal(render({}).component, original.component)
  assert.equal(render({ ...props.block, error: { code: 'ASK_CANCELLED' } }).component, original.component)
  assert.equal(render(props.block).component.name, 'Recovery')
  for (const key of ['active', 'settled']) {
    assert.equal(render(props.block, { active: [], settled: [], [key]: [{ callId: 'a' }] }).component, original.component)
    assert.equal(render(props.block, { active: [], settled: [], [key]: [{ callId: 'another-call' }] }).component.name, 'Recovery')
  }
  assert.equal(await send('chosen answer'), 'chosen answer')
  assert.equal(session, 'original-session')
  conversationAvailable = false
  assert.throws(() => send('chosen answer'), /原会话尚未加载/)
})

import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {rm} from 'node:fs/promises';
import {join} from 'node:path';
import {handleApi} from '../server/api.js';

function mockResponse() {
  return {
    status: 0,
    headers: {},
    body: '',
    headersSent: false,
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
      this.headersSent = true;
      return this;
    },
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(body = '') { this.body = String(body); }
  };
}

test('LeetCode read endpoints reuse browser cache and bypass it on refresh or live', async () => {
  const realFetch = globalThis.fetch;
  const calls = [];
  let refreshCalls = 0;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (!url.includes('leetcode.com/graphql')) return realFetch(input, init);
    const payload = JSON.parse(String(init.body || '{}'));
    if (String(payload.query || '').includes('questionData')) {
      return Response.json({data: {question: {
        questionId: '90001', questionFrontendId: '90001', title: 'Cache Probe', titleSlug: 'cache-probe-two-sum',
        content: '<p>Return the sum.</p><pre>Input: [1, 2]\nOutput: 3</pre>', difficulty: 'Easy', isPaidOnly: false,
        hints: [], topicTags: [], codeSnippets: [], metaData: null, exampleTestcases: '', categoryTitle: 'Algorithms'
      }}});
    }
    refreshCalls += 1;
    calls.push(payload.variables);
    return Response.json({data: {problemsetQuestionList: {total: 1, questions: [{
      acRate: 50, difficulty: 'Easy', questionFrontendId: '90002', title: 'List Probe', titleSlug: 'list-probe',
      topicTags: [], isPaidOnly: false
    }]}}});
  };

  const listQuery = `cache-probe-${process.pid}-${Date.now()}`;
  const problemSlug = 'cache-probe-two-sum';
  const listCache = join('.cache', 'leetcode', 'list-' + createHash('sha1')
    .update(JSON.stringify({searchKeywords: listQuery.slice(0, 100), size: 2, offset: 0})).digest('hex') + '.json');
  const problemCache = join('.cache', 'leetcode', 'problem-' + createHash('sha1')
    .update(JSON.stringify(problemSlug)).digest('hex') + '.json');
  try {
    const first = mockResponse();
    await handleApi({method: 'GET', headers: {}, socket: {}}, first,
      new URL(`http://localhost/api/leetcode/problems?query=${listQuery}&limit=2&refresh=1`));
    assert.equal(first.status, 200);
    assert.equal(first.headers['Cache-Control'], 'no-store');
    assert.equal(refreshCalls, 1);

    const repeat = mockResponse();
    await handleApi({method: 'GET', headers: {}, socket: {}}, repeat,
      new URL(`http://localhost/api/leetcode/problems?query=${listQuery}&limit=2`));
    assert.equal(repeat.status, 200);
    assert.match(repeat.headers['Cache-Control'], /^private, max-age=300/);
    assert.equal(refreshCalls, 1, 'a normal repeat read should use the server cache without another upstream call');

    const live = mockResponse();
    await handleApi({method: 'GET', headers: {}, socket: {}}, live,
      new URL(`http://localhost/api/leetcode/problem?slug=${problemSlug}&live=1`));
    assert.equal(live.status, 200);
    assert.equal(live.headers['Cache-Control'], 'no-store');

    const problem = mockResponse();
    await handleApi({method: 'GET', headers: {}, socket: {}}, problem,
      new URL(`http://localhost/api/leetcode/problem?slug=${problemSlug}`));
    assert.equal(problem.status, 200);
    assert.match(problem.headers['Cache-Control'], /^private, max-age=900/);
    assert.equal(calls.length, 1, 'the live problem request should still be the only list upstream call');
  } finally {
    globalThis.fetch = realFetch;
    await rm(listCache, {force: true});
    await rm(problemCache, {force: true});
  }
});

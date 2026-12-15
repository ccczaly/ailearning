import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fullExperimentPath, matchSubject, moduleNames, subjects } from '../src/home-experiments.ts';

for (const [course, titles] of Object.entries(subjects)) {
  test(`${course}: each published lesson maps to its own home scene`, () => {
    const content = JSON.parse(readFileSync(new URL(`../content/${course}.json`, import.meta.url), 'utf8'));
    const lessons = content.chapters.flatMap(chapter => chapter.lessons);
    assert.equal(content.slug, course);
    assert.ok(moduleNames[course]);
    assert.equal(titles.length, lessons.length);
    for (const [index, lesson] of lessons.entries()) {
      assert.deepEqual(matchSubject(course, lesson.title), { course, lesson: index + 1 }, lesson.title);
      const path = fullExperimentPath(lesson.body);
      const demo = lesson.body.match(/^~~~(?:agent|rag)\s+([\s\S]*?)^~~~/m);
      if (!demo) {
        assert.equal(path, undefined);
        continue;
      }
      const config = JSON.parse(demo[1]);
      assert.ok(path && path.startsWith('/demos/') && existsSync(new URL('../public' + path, import.meta.url)), lesson.title);
      assert.ok(path.endsWith('/' + (config.demoId ?? 'agent-intro') + '/index.html'));
    }
  });
}

test('unrelated titles, unknown courses and unregistered demo paths are not offered', () => {
  assert.equal(matchSubject('rag', '多轮消息：带上前文'), undefined);
  assert.equal(matchSubject('constructor', 'N-gram'), undefined);
  assert.equal(fullExperimentPath('~~~rag\n{"kind":"rag-demo","demoId":"../unknown","title":"test"}\n~~~'), undefined);
  assert.equal(fullExperimentPath(null), undefined);
});

/**
 * Conventional commits, with `merge` added to the allowed types: every phase is
 * merged into develop with `git merge --no-ff` and a `merge: phase N ...`
 * subject, which the default type list would reject.
 */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'build',
        'chore',
        'ci',
        'docs',
        'feat',
        'fix',
        'merge',
        'perf',
        'refactor',
        'revert',
        'style',
        'test',
      ],
    ],
    'body-max-line-length': [1, 'always', 100],
  },
};

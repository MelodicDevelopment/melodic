import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import prettierConfig from 'eslint-config-prettier';

const codeFiles = ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.mjs', '**/*.cjs'];
const ignorePatterns = [
	'**/dist/**',
	'**/lib/**',
	'**/node_modules/**',
	'**/coverage/**',
	'**/.vite/**',
	// Generated output that is committed to the repo.
	'bundle/**',
	'packages/melodic-components/assets/**'
];

export default [
	{ ignores: ignorePatterns },
	{
		files: codeFiles,
		languageOptions: {
			parser: tsparser,
			parserOptions: {
				ecmaVersion: 2022,
				sourceType: 'module'
			}
		},
		plugins: {
			'@typescript-eslint': tseslint
		},
		rules: {
			'no-unused-vars': 'off',
			'brace-style': ['error', '1tbs'],
			'curly': ['error', 'all'],
			'default-case': 'error',
			// `x == null` is the idiomatic null-or-undefined check.
			'eqeqeq': ['error', 'always', { null: 'ignore' }],
			'no-fallthrough': 'error',
			'no-var': 'error',
			'one-var': ['error', 'never'],
			'prefer-const': 'error',
			'semi': ['error', 'always'],
			'@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports', fixStyle: 'inline-type-imports' }],
			'@typescript-eslint/naming-convention': [
				'error',
				{ selector: 'class', format: ['PascalCase'] },
				{ selector: 'interface', format: ['PascalCase'] },
				{ selector: 'typeAlias', format: ['PascalCase'] },
				{ selector: 'enum', format: ['PascalCase'] },
				{ selector: 'enumMember', format: ['PascalCase'] },
				{ selector: 'parameter', format: null, filter: { regex: '^_+$', match: true } },
				{ selector: 'variable', format: null, filter: { regex: '^_+$', match: true } },
				{ selector: 'function', modifiers: ['exported'], format: ['camelCase', 'PascalCase'] },
				{ selector: 'variable', modifiers: ['exported', 'const'], format: ['camelCase', 'PascalCase', 'UPPER_CASE'] },
				{ selector: 'classMethod', format: ['camelCase'] },
				// `private readonly _onClick = () => …` and `_onClick()` are both in use.
				{ selector: 'classMethod', modifiers: ['private'], format: ['camelCase'], leadingUnderscore: 'allow' },
				{ selector: 'function', format: ['camelCase'] },
				// `_event`: an intentionally unused parameter that keeps its name.
				{ selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow' },
				{ selector: 'variable', modifiers: ['const'], format: ['camelCase', 'PascalCase', 'UPPER_CASE'] },
				{ selector: 'variable', format: ['camelCase', 'PascalCase'] },
				{ selector: 'classProperty', modifiers: ['private'], format: ['camelCase'], leadingUnderscore: 'require' },
				{ selector: 'classProperty', modifiers: ['protected', 'public'], format: ['camelCase'], leadingUnderscore: 'forbid' }
			],
			'@typescript-eslint/explicit-member-accessibility': ['error', {
				accessibility: 'explicit',
				overrides: { constructors: 'off' }
			}],
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/no-unused-vars': [
				'error',
				{
					argsIgnorePattern: '^_',
					caughtErrorsIgnorePattern: '^_+$',
					varsIgnorePattern: '^_+$'
				}
			]
		}
	},
	{
		// Fixtures, demo apps and scaffolds are written the way the docs show
		// application code: public members without the keyword.
		files: ['tests/**', '**/tests/**', 'web/**', 'packages/cli/templates/**'],
		rules: {
			'@typescript-eslint/explicit-member-accessibility': 'off'
		}
	},
	prettierConfig
];

import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
export default [{ignores:['dist/**','node_modules/**']},...tseslint.configs.recommended,hooks.configs.flat.recommended];

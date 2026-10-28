# Imuni Digital

Aplicativo mobile do TCC, desenvolvido com React Native, Expo e TypeScript.

## Executar

Requisitos: Node.js 24 LTS e npm. Na primeira vez, execute `npm install`.

```powershell
npm start
```

Instale o Expo Go no celular e leia o QR code mostrado no terminal. O celular e o computador devem estar na mesma rede. A versão do Expo Go precisa ser compatível com o SDK 58 usado neste projeto.

## Arquivos

- `index.ts`: registra o aplicativo no Expo.
- `App.tsx`: componente principal; exibe a tela de login.
- `src/screens/LoginScreen.tsx`: estrutura inicial do login.
- `src/screens/CadastroScreen.tsx`: estrutura inicial do cadastro.
- `assets/images/`: imagens do aplicativo.
- `app.json`: nome, ícones e configurações do Expo.
- `package.json`: dependências e comandos.
- `tsconfig.json`: configuração do TypeScript.

As telas ainda são estruturas básicas. O visual do protótipo, a navegação e a integração com o back-end serão implementados nas próximas etapas.
Os ícones fornecidos pelo template Expo são provisórios.

## Verificar

```powershell
npm run typecheck
npx expo export --platform android --output-dir dist
```

A exportação verifica a geração do bundle; não produz um APK nem substitui o teste no celular.

## Dependências

Na configuração inicial, `npm audit` relatou 8 alertas (5 baixos e 3 altos), envolvendo dependências transitivas do Expo, incluindo `deepmerge` e `zod`. A correção automática sugerida envolve um downgrade incompatível do Expo. Revisar atualizações compatíveis antes de publicar o aplicativo.

Não versionar senhas, tokens ou arquivos `.env`. O `.gitignore` também exclui dependências e arquivos gerados.

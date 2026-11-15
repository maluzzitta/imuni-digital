import { useState } from 'react';
import { Alert, View } from 'react-native';
import { signInWithEmailAndPassword } from 'firebase/auth';

import { AuthField } from '../components/AuthField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';
import { auth } from '../services/firebaseConfig';

type Props = {
    onEntrar: () => void;
};

// Reúne os campos, a autenticação e a navegação após o sucesso.
export default function LoginScreen({ onEntrar }: Props) {
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [carregando, setCarregando] = useState(false);

    // Confirma os dados no Firebase antes de abrir o dashboard.
    async function fazerLogin() {
        const emailFormatado = email.trim();

        if (!emailFormatado || !senha) {
            Alert.alert(
                'Atenção',
                'Preencha o e-mail e a senha para entrar.',
            );
            return;
        }

        setCarregando(true);

        try {
            await signInWithEmailAndPassword(
                auth,
                emailFormatado,
                senha,
            );
        } catch {
            Alert.alert(
                'Não foi possível entrar',
                'Confira seu e-mail, sua senha e sua conexão.',
            );
            return;
        } finally {
            setCarregando(false);
        }

        // BANCO (Carol): após autenticar, carregar os dados do perfil antes de abrir o dashboard.
        // Só executa depois que o Firebase confirma o login.
        setSenha('');
        onEntrar();
    }

    return (
        <View>
            <AuthField
                label="EMAIL"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                value={email}
                onChangeText={setEmail}
                editable={!carregando}
            />

            <AuthField
                label="SENHA"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                value={senha}
                onChangeText={setSenha}
                editable={!carregando}
            />

            {/* Sem onPress durante o envio, o botão fica desabilitado. */}
            <PrimaryButton
                label={carregando ? 'Entrando...' : 'Entrar'}
                onPress={carregando ? undefined : fazerLogin}
            />

            <GoogleLoginButton />
        </View>
    );
}

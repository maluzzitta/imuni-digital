import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from './PrimaryButton';
import { colors } from '../theme/colors';

type Pessoa = {
    id: string;
    nome: string;
    cor: string;
};

type Props = {
    data: Date;
    pessoas: Pessoa[];
    onAdicionar: (pessoa: Pessoa, vacina: string) => void;
};

export function AgendamentoForm({
    data,
    pessoas,
    onAdicionar,
}: Props) {
    const [aberto, setAberto] = useState(false);
    const [vacina, setVacina] = useState('');
    const [pessoaId, setPessoaId] = useState(pessoas[0]?.id ?? '');
    const [erro, setErro] = useState('');

    // Valida o formulário e entrega os dados ao calendário.
    function adicionarAgendamento() {
        const pessoa = pessoas.find(item => item.id === pessoaId);

        if (!pessoa || !vacina.trim()) {
            setErro('Escolha a pessoa e informe o nome da vacina.');
            return;
        }

        onAdicionar(pessoa, vacina.trim());

        // Limpa e fecha o formulário depois de adicionar.
        setVacina('');
        setErro('');
        setAberto(false);
    }

    if (!aberto) {
        return (
            <PrimaryButton
                label="+ Adicionar agendamento"
                onPress={() => setAberto(true)}
            />
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>
                Novo agendamento
            </Text>

            <Text style={styles.description}>
                Para {data.toLocaleDateString('pt-BR')}
            </Text>

            <Text style={styles.label}>PARA QUEM?</Text>

            <View style={styles.people}>
                {pessoas.map(pessoa => {
                    const selecionada = pessoa.id === pessoaId;

                    return (
                        <Pressable
                            key={pessoa.id}
                            onPress={() => setPessoaId(pessoa.id)}
                            accessibilityRole="button"
                            accessibilityState={{ selected: selecionada }}
                            style={[
                                styles.person,
                                selecionada && {
                                    borderColor: pessoa.cor,
                                    backgroundColor: `${pessoa.cor}20`,
                                },
                            ]}
                        >
                            <Text style={styles.personName}>
                                {pessoa.nome}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            <Text style={styles.label}>NOME DA VACINA</Text>

            <TextInput
                value={vacina}
                onChangeText={setVacina}
                placeholder="Digite o nome da vacina"
                placeholderTextColor={colors.muted}
                accessibilityLabel="Nome da vacina"
                style={styles.input}
            />

            {erro !== '' && (
                <Text accessibilityRole="alert" style={styles.error}>
                    {erro}
                </Text>
            )}

            <PrimaryButton
                label="Adicionar"
                onPress={adicionarAgendamento}
            />

            <Pressable
                onPress={() => {
                    setAberto(false);
                    setVacina('');
                    setErro('');
                }}
                accessibilityRole="button"
                style={styles.cancel}
            >
                <Text style={styles.personName}>Cancelar</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 16,
        padding: 18,
        borderRadius: 20,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: colors.border,
    },

    title: {
        color: colors.ink,
        fontSize: 18,
        fontWeight: '700',
    },

    description: {
        color: colors.muted,
        fontSize: 14,
        marginTop: 6,
    },

    label: {
        color: colors.text,
        fontSize: 12,
        fontWeight: '700',
        marginTop: 20,
        marginBottom: 10,
    },

    people: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },

    person: {
        minHeight: 44,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: colors.border,
        justifyContent: 'center',
    },

    personName: {
        color: colors.ink,
        fontSize: 14,
        fontWeight: '600',
    },

    input: {
        minHeight: 48,
        borderBottomWidth: 1,
        borderBottomColor: colors.text,
        color: colors.ink,
        fontSize: 16,
        paddingVertical: 12,
        marginBottom: 16,
    },

    error: {
        color: '#8C3535',
        fontSize: 13,
        marginBottom: 12,
    },

    cancel: {
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
});
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowLeft, Download, Filter, Search } from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../theme/colors';


export type VacinaHistorico = {
    id: string;
    nome: string;
    dose: string;
    local: string;
    dataAplicacao: string;
};

type Props = {
    onVoltar: () => void;
    vacinas?: VacinaHistorico[];
};

const vacinasExemplo: VacinaHistorico[] = [
    {
        id: 'covid-2026',
        nome: 'COVID-19 (Bivalente)',
        dose: 'Dose de Reforço',
        local: 'UBS Central',
        dataAplicacao: '15-08-2025',
    },
    {
        id: 'hepatite-2025',
        nome: 'Hepatite B',
        dose: '3ª Dose',
        local: 'Posto do Bairro',
        dataAplicacao: '12-07-2025',
    },
    {
        id: 'triplice-2025',
        nome: 'Tríplice Viral (SCR)',
        dose: 'Dose Única',
        local: 'Clínica Imune',
        dataAplicacao: '12-06-2024',
    },
    {
        id: 'tetano-2024',
        nome: 'Tétano e Difteria (dT)',
        dose: 'Reforço Decenal',
        local: 'UBS Central',
        dataAplicacao: '19-05-2024',
    },
];

function formatarData(data: string) {
    const [dia, mes, ano] = data.split('/').map(Number);
    const dataLocal = new Date(dia, mes - 1, ano);

    return dataLocal.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function escaparHtml(texto: string) {
    return texto
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Monta uma tabela simples com todo o histórico recebido pela tela.
function montarHtmlDoPdf(vacinas: VacinaHistorico[]) {
    const linhas = vacinas
        .map(vacina => `
            <tr>
                <td>${escaparHtml(vacina.nome)}</td>
                <td>${escaparHtml(vacina.dose)}</td>
                <td>${escaparHtml(vacina.local)}</td>
                <td>${formatarData(vacina.dataAplicacao)}</td>
            </tr>
        `)
        .join('');

    return `
        <!DOCTYPE html>
        <html lang="pt-BR">
            <head>
                <meta charset="utf-8" />
                <style>
                    body { font-family: Arial, sans-serif; padding: 24px; color: #1E293B; }
                    h1 { color: #1E5F46; }
                    p { color: #64748B; }
                    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
                    th, td { padding: 12px 8px; border-bottom: 1px solid #BBCFC5; text-align: left; }
                    th { color: #1E5F46; }
                </style>
            </head>
            <body>
                <h1>Carteira de vacinação</h1>
                <p>Histórico de vacinas aplicadas</p>
                <table>
                    <thead>
                        <tr>
                            <th>Vacina</th>
                            <th>Dose</th>
                            <th>Local</th>
                            <th>Data</th>
                        </tr>
                    </thead>
                    <tbody>${linhas}</tbody>
                </table>
            </body>
        </html>
    `;
}

export default function HistoricoScreen({
    onVoltar,
    vacinas = vacinasExemplo,
}: Props) {
    const [busca, setBusca] = useState('');

    // Pesquisa por vacina, dose, local ou data.
    const vacinasFiltradas = vacinas.filter(vacina => {
        const termo = busca.trim().toLocaleLowerCase('pt-BR');

        return [
            vacina.nome,
            vacina.dose,
            vacina.local,
            formatarData(vacina.dataAplicacao),
        ].some(valor => valor.toLocaleLowerCase('pt-BR').includes(termo));
    });

    // Gera o PDF do histórico completo, mesmo se a pesquisa estiver filtrada.
    async function baixarPdf() {
        if (vacinas.length === 0) {
            Alert.alert(
                'Histórico vazio',
                'Não há vacinas para incluir na carteira em PDF.',
            );
            return;
        }

        try {
            const arquivo = await Print.printToFileAsync({
                html: montarHtmlDoPdf(vacinas),
            });

            const compartilhamentoDisponivel =
                await Sharing.isAvailableAsync();

            if (!compartilhamentoDisponivel) {
                Alert.alert(
                    'Compartilhamento indisponível',
                    'Não foi possível abrir as opções para salvar o PDF.',
                );
                return;
            }

            await Sharing.shareAsync(arquivo.uri, {
                mimeType: 'application/pdf',
                dialogTitle: 'Carteira de vacinação',
            });
        } catch {
            Alert.alert(
                'Não foi possível gerar o PDF',
                'Tente novamente em alguns instantes.',
            );
        }
    }

    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
                <View pointerEvents="none" style={styles.background} />

                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        <Pressable
                            onPress={onVoltar}
                            accessibilityRole="button"
                            accessibilityLabel="Voltar para vacinas"
                            style={styles.headerButton}
                        >
                            <ArrowLeft size={20} color={colors.ink} />
                        </Pressable>

                        <Text style={styles.title}>Histórico</Text>

                        <View style={styles.headerSpacer} />
                    </View>

                    <View style={styles.searchBar}>
                        <Search size={20} color={colors.muted} />

                        <TextInput
                            value={busca}
                            onChangeText={setBusca}
                            placeholder="Buscar vacinas..."
                            placeholderTextColor={colors.muted}
                            accessibilityLabel="Buscar vacinas"
                            style={styles.searchInput}
                        />

                        {/* Ícone visual do filtro, como no protótipo. */}
                        <Filter size={20} color={colors.primary} />
                    </View>

                    <Text style={styles.sectionTitle}>
                        VACINAS APLICADAS
                    </Text>

                    {vacinasFiltradas.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Text style={styles.emptyTitle}>
                                Nenhuma vacina encontrada
                            </Text>
                            <Text style={styles.emptyDescription}>
                                Tente pesquisar por outro nome, dose ou local.
                            </Text>
                        </View>
                    ) : (
                        vacinasFiltradas.map(vacina => (
                            <View key={vacina.id} style={styles.vaccineCard}>
                                <View style={styles.cardHeader}>
                                    <Text style={styles.vaccineName}>
                                        {vacina.nome}
                                    </Text>

                                    <View style={styles.statusBadge}>
                                        <Text style={styles.statusText}>
                                            APLICADA
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.detailsRow}>
                                    <View style={styles.detailColumn}>
                                        <Text style={styles.detailLabel}>
                                            {vacina.dose}
                                        </Text>
                                        <Text style={styles.detailValue}>
                                            {vacina.local}
                                        </Text>
                                    </View>

                                    <View style={[styles.detailColumn, styles.dateColumn]}>
                                        <Text style={styles.detailLabel}>
                                            Data de aplicação
                                        </Text>
                                        <Text style={styles.detailValue}>
                                            {formatarData(vacina.dataAplicacao)}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        ))
                    )}

                    <Pressable
                        onPress={baixarPdf}
                        accessibilityRole="button"
                        accessibilityLabel="Baixar PDF da carteira"
                        style={({ pressed }) => [
                            styles.downloadButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Download size={20} color={colors.white} />
                        <Text style={styles.downloadText}>
                            Baixar PDF da Carteira
                        </Text>
                    </Pressable>
                </ScrollView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.mint,
    },

    background: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        backgroundColor: '#F3F8F6',
        backgroundImage: [
            'radial-gradient(ellipse at 0% 0%, #E0F2EC 15%, #E0F2EC00 75%)',
            'radial-gradient(ellipse at 100% 100%, #E0F2EC 15%, #E0F2EC00 75%)',
        ].join(', '),
    },

    content: {
        flexGrow: 1,
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
        paddingHorizontal: 24,
        paddingBottom: 24,
    },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 12,
        paddingBottom: 20,
    },

    headerButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.back,
        alignItems: 'center',
        justifyContent: 'center',
    },

    title: {
        color: colors.ink,
        fontSize: 18,
        fontWeight: '700',
    },

    headerSpacer: {
        width: 44,
    },

    searchBar: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 14,
        marginBottom: 22,
        borderRadius: 16,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: colors.border,
    },

    searchInput: {
        flex: 1,
        minHeight: 46,
        color: colors.ink,
        fontSize: 15,
    },

    sectionTitle: {
        color: colors.muted,
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.6,
        marginBottom: 12,
    },

    vaccineCard: {
        padding: 14,
        marginBottom: 10,
        borderRadius: 16,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: '#DFE7E4',
    },

    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 10,
    },

    vaccineName: {
        flex: 1,
        color: colors.ink,
        fontSize: 14,
        fontWeight: '700',
    },

    statusBadge: {
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 12,
        backgroundColor: '#E6F5F0',
    },

    statusText: {
        color: colors.text,
        fontSize: 10,
        fontWeight: '700',
    },

    detailsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },

    detailColumn: {
        flex: 1,
        gap: 3,
    },

    dateColumn: {
        alignItems: 'flex-end',
    },

    detailLabel: {
        color: colors.muted,
        fontSize: 10,
    },

    detailValue: {
        color: colors.ink,
        fontSize: 11,
        fontWeight: '600',
    },

    emptyCard: {
        alignItems: 'center',
        padding: 24,
        marginBottom: 12,
        borderRadius: 16,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: '#DFE7E4',
    },

    emptyTitle: {
        color: colors.ink,
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 6,
    },

    emptyDescription: {
        color: colors.muted,
        fontSize: 13,
        textAlign: 'center',
    },

    downloadButton: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingHorizontal: 18,
        marginTop: 8,
        borderRadius: 24,
        backgroundColor: colors.text,
    },

    downloadText: {
        color: colors.white,
        fontSize: 14,
        fontWeight: '700',
    },

    pressed: {
        opacity: 0.8,
    },
});
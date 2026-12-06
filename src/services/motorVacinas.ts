export type PerfilCalculo = {
    dataNascimento: string; // "DD/MM/AAAA" ou "AAAA-MM-DD"
    sexo?: string;          // "Feminino" | "Masculino" | outro
    gestante?: boolean;
};

export type VacinaHistorico = {
    id?: string;
    nome: string;
    dataAplicacao?: string; // "DD/MM/AAAA"
    criadoEm?: string;      // "DD/MM/AAAA" (fallback apenas para doses sazonais/atuais)
    dose?: string;
    vacinaOficialSus?: boolean | null;
    codigoSus?: string | null;
};

export type StatusVacina = 'atrasada' | 'pendente' | 'proxima';

export type SugestaoVacina = {
    codigo: string;
    nome: string;
    doseRecomendada: string;
    status: StatusVacina;
    idadeRecomendadaTexto: string;
    dataPrevista?: string; // "DD/MM/AAAA"
    motivo: string;
    prioridade: number; // menor número = mais urgente
};

export type ResultadoCalculoVacinal = {
    proximaVacina: SugestaoVacina | null;
    pendentes: SugestaoVacina[];
    futuras: SugestaoVacina[];
};

export type ItemChecklistVacinal = {
    chave: string;
    codigo: string;
    vacinaSusId: string | null;
    sigla: string;
    nome: string;
    doseRecomendada: string;
    idadeRecomendadaTexto: string;
    motivo: string;
    statusOriginal: StatusVacina;
};

// ---------------- UTILITÁRIOS DE DATA E TEXTO ----------------

function zerarHora(data: Date): Date {
    return new Date(data.getFullYear(), data.getMonth(), data.getDate());
}

function parseData(dataStr?: string): Date | null {
    if (!dataStr) return null;
    const limpa = dataStr.trim();

    if (/^\d{2}\/\d{2}\/\d{4}$/.test(limpa)) {
        const [d, m, a] = limpa.split('/').map(Number);
        const dt = new Date(a, m - 1, d);
        if (dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d) {
            return dt;
        }
        return null;
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(limpa)) {
        const [a, m, d] = limpa.slice(0, 10).split('-').map(Number);
        const dt = new Date(a, m - 1, d);
        if (dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d) {
            return dt;
        }
        return null;
    }
    return null;
}

function formatarDataBR(data: Date): string {
    const d = String(data.getDate()).padStart(2, '0');
    const m = String(data.getMonth() + 1).padStart(2, '0');
    const a = data.getFullYear();
    return `${d}/${m}/${a}`;
}

function adicionarDias(base: Date, dias: number): Date {
    const copia = new Date(base.getTime());
    copia.setDate(copia.getDate() + dias);
    return zerarHora(copia);
}

function adicionarMeses(base: Date, meses: number): Date {
    const copia = new Date(base.getTime());
    copia.setMonth(copia.getMonth() + meses);
    return zerarHora(copia);
}

function adicionarAnos(base: Date, anos: number): Date {
    const copia = new Date(base.getTime());
    copia.setFullYear(copia.getFullYear() + anos);
    return zerarHora(copia);
}

function maiorData(a: Date, b: Date | null): Date {
    if (!b) return a;
    return a.getTime() >= b.getTime() ? a : b;
}

function calcularIdadeEmMeses(nascimento: Date, referencia: Date): number {
    let meses = (referencia.getFullYear() - nascimento.getFullYear()) * 12;
    meses += referencia.getMonth() - nascimento.getMonth();
    if (referencia.getDate() < nascimento.getDate()) {
        meses -= 1;
    }
    return Math.max(0, meses);
}

function normalizarTexto(texto: string): string {
    return texto
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
}

function definirStatusPorData(dataAlvo: Date, hoje: Date): StatusVacina {
    const alvo = zerarHora(dataAlvo).getTime();
    const atual = zerarHora(hoje).getTime();
    if (alvo < atual) return 'atrasada';
    if (alvo === atual) return 'pendente';
    return 'proxima';
}

function identificarCodigosVacina(nome: string): string[] {
    const n = normalizarTexto(nome);
    if (!n) return ['OUTRA'];

    if (n.includes('tetraviral') || n.includes('tetra viral') || /\bscrv\b/.test(n)) {
        return ['SCR', 'VZ'];
    }
    if (n.includes('dtpa') || n.includes('triplice bacteriana acelular')) return ['DTPA'];
    if (n.includes('vvsr') || n.includes('sincicial') || /\bvsr\b/.test(n)) return ['VVSR'];
    if (n.includes('penta') || n.includes('dtp+hb+hib')) return ['PENTA'];
    if (n.includes('hepatite b') || n.includes('hep b') || /\bhb\b/.test(n)) return ['HB'];
    if (n.includes('hepatite a') || n.includes('hep a') || /\bha\b/.test(n)) return ['HA'];
    if (/\bbcg\b/.test(n) || n.includes('tuberculose')) return ['BCG'];
    if (
        /\bvip\b/.test(n) ||
        /\bvop\b/.test(n) ||
        n.includes('polio') ||
        n.includes('paralisia infantil') ||
        n.includes('sabin')
    ) {
        return ['VIP'];
    }
    if (n.includes('rotavirus') || /\bvrh\b/.test(n)) return ['VRH'];
    if (
        n.includes('pneumo') ||
        /\bvpc\s*10\b/.test(n) ||
        /\bvpc\s*20\b/.test(n) ||
        /\bvpc\b/.test(n) ||
        /\bvpp\s*23\b/.test(n)
    ) {
        return ['PNEUMO'];
    }
    if (n.includes('acwy')) return ['MEN_ACWY'];
    if (n.includes('meningo') || n.includes('meningite') || /\bmen\s*c\b/.test(n) || /\bmenc\b/.test(n)) {
        return ['MEN_C'];
    }
    if (n.includes('influenza') || n.includes('gripe') || /\binf3\b/.test(n) || n.includes('h1n1')) {
        return ['INFLUENZA'];
    }
    if (
        n.includes('covid') ||
        n.includes('sars-cov') ||
        n.includes('pfizer') ||
        n.includes('comirnaty') ||
        n.includes('coronavac') ||
        n.includes('astrazeneca') ||
        n.includes('janssen') ||
        n.includes('moderna') ||
        n.includes('spikevax')
    ) {
        return ['COVID'];
    }
    if (n.includes('febre amarela') || /\bvfa\b/.test(n)) return ['VFA'];
    if (
        n.includes('triplice viral') ||
        /\bscr\b/.test(n) ||
        n.includes('sarampo') ||
        n.includes('caxumba') ||
        n.includes('rubeola') ||
        /\bmmr\b/.test(n)
    ) {
        return ['SCR'];
    }
    if ((/\bdtp\b/.test(n) || n.includes('triplice bacteriana')) && !n.includes('dtpa') && !n.includes('acelular')) {
        return ['DTP'];
    }
    if (n.includes('varicela') || n.includes('catapora') || /\bvz\b/.test(n)) return ['VZ'];
    if (n.includes('hpv') || n.includes('papilomavirus')) return ['HPV4'];
    if (n.includes('dengue') || /\bdng4\b/.test(n) || n.includes('qdenga')) return ['DNG4'];
    if (
        n.includes('dupla adulto') ||
        n.includes('tetano') ||
        n.includes('antitetanica') ||
        /\bdt\b/.test(n)
    ) {
        return ['DT'];
    }

    return ['OUTRA'];
}

function obterDoses(historico: VacinaHistorico[], codigos: string[]) {
    return historico
        .filter(v => {
            if (v.vacinaOficialSus === false) {
                return false;
            }
            if (v.vacinaOficialSus === true && v.codigoSus) {
                return codigos.includes(v.codigoSus);
            }
            const encontrados = identificarCodigosVacina(v.nome);
            return encontrados.some(c => codigos.includes(c));
        })
        .map(v => ({
            ...v,
            dataObj: parseData(v.dataAplicacao),
            criadoEmObj: parseData(v.criadoEm),
            doseNorm: normalizarTexto(v.dose || ''),
        }))
        .sort((a, b) => (a.dataObj?.getTime() || 0) - (b.dataObj?.getTime() || 0));
}

function timestampPrevisto(item: SugestaoVacina): number {
    const dt = parseData(item.dataPrevista);
    return dt ? zerarHora(dt).getTime() : Number.MAX_SAFE_INTEGER;
}

// ---------------- MOTOR PRINCIPAL (CNV 2026) ----------------

export function calcularProximasVacinas(
    perfil: PerfilCalculo,
    historico: VacinaHistorico[],
): ResultadoCalculoVacinal {
    const hoje = zerarHora(new Date());
    const nascimento = parseData(perfil.dataNascimento);

    if (!nascimento) {
        return { proximaVacina: null, pendentes: [], futuras: [] };
    }

    const idadeMeses = calcularIdadeEmMeses(nascimento, hoje);
    const idadeAnos = Math.floor(idadeMeses / 12);
    const isFeminino = normalizarTexto(perfil.sexo || '').startsWith('f');
    const isGestante = isFeminino && Boolean(perfil.gestante);

    const pendentes: SugestaoVacina[] = [];
    const futuras: SugestaoVacina[] = [];

    const adicionar = (item: SugestaoVacina) => {
        if (item.status === 'proxima') {
            futuras.push(item);
        } else {
            pendentes.push(item);
        }
    };

    // 1. GESTANTE (dTpa e VVSR)
    if (isGestante) {
        const dtpaDoses = obterDoses(historico, ['DTPA']);
        const ultimaDtpaItem = dtpaDoses[dtpaDoses.length - 1];
        const ultimaDtpa = ultimaDtpaItem?.dataObj || ultimaDtpaItem?.criadoEmObj || null;
        const tomouDtpaRecente =
            ultimaDtpa !== null &&
            hoje.getTime() - ultimaDtpa.getTime() < 270 * 86400000;

        if (!tomouDtpaRecente) {
            adicionar({
                codigo: 'DTPA',
                nome: 'dTpa (Tríplice Bacteriana Acelular)',
                doseRecomendada: '1 dose (a partir da 20ª semana)',
                status: 'pendente',
                idadeRecomendadaTexto: 'A partir da 20ª semana de gestação',
                motivo: 'Proteção da gestante e do recém-nascido contra coqueluche, difteria e tétano.',
                prioridade: 1,
            });
        }

        const vvsrDoses = obterDoses(historico, ['VVSR']);
        const ultimaVvsrItem = vvsrDoses[vvsrDoses.length - 1];
        const ultimaVvsr = ultimaVvsrItem?.dataObj || ultimaVvsrItem?.criadoEmObj || null;
        const tomouVvsrRecente =
            ultimaVvsr !== null &&
            hoje.getTime() - ultimaVvsr.getTime() < 270 * 86400000;

        if (!tomouVvsrRecente) {
            adicionar({
                codigo: 'VVSR',
                nome: 'Vírus Sincicial Respiratório (VVSR)',
                doseRecomendada: 'Dose única (a partir da 28ª semana)',
                status: 'pendente',
                idadeRecomendadaTexto: 'A partir da 28ª semana de gestação',
                motivo: 'Protege o bebê contra bronquiolite grave nos primeiros 6 meses de vida.',
                prioridade: 2,
            });
        }
    }

    // 2. BCG (ao nascer até 4 anos, 11 meses e 29 dias)
    if (idadeAnos < 5) {
        const bcg = obterDoses(historico, ['BCG']);
        if (bcg.length === 0) {
            adicionar({
                codigo: 'BCG',
                nome: 'BCG',
                doseRecomendada: 'Dose única',
                status: idadeMeses >= 1 ? 'atrasada' : 'pendente',
                idadeRecomendadaTexto: 'Ao nascer',
                dataPrevista: formatarDataBR(nascimento),
                motivo: 'Prevenção das formas graves de tuberculose.',
                prioridade: 1,
            });
        }
    }

    // 3. HEPATITE B (ao nascer; <7 anos via Penta; >=7 anos esquema 0, 1 e 6 meses)
    const dosesHB = obterDoses(historico, ['HB', 'PENTA']);
    if (idadeMeses < 1 && dosesHB.length === 0) {
        adicionar({
            codigo: 'HB',
            nome: 'Hepatite B',
            doseRecomendada: '1ª dose ao nascer',
            status: 'pendente',
            idadeRecomendadaTexto: 'Ao nascer',
            dataPrevista: formatarDataBR(nascimento),
            motivo: 'Prevenção contra Hepatite B.',
            prioridade: 1,
        });
    } else if (idadeAnos >= 7 && dosesHB.length < 3) {
        const primeiraData = dosesHB[0]?.dataObj || null;
        const ultimaData = dosesHB[dosesHB.length - 1]?.dataObj || null;

        let dataAlvo: Date | null = null;
        if (dosesHB.length === 1 && primeiraData) {
            dataAlvo = adicionarMeses(primeiraData, 1);
        } else if (dosesHB.length === 2 && primeiraData) {
            const seisMesesAposPrimeira = adicionarMeses(primeiraData, 6);
            const doisMesesAposSegunda = ultimaData ? adicionarMeses(ultimaData, 2) : null;
            dataAlvo = maiorData(seisMesesAposPrimeira, doisMesesAposSegunda);
        }

        const status: StatusVacina = dataAlvo ? definirStatusPorData(dataAlvo, hoje) : 'atrasada';
        adicionar({
            codigo: 'HB',
            nome: 'Hepatite B',
            doseRecomendada: `${dosesHB.length + 1}ª dose`,
            status,
            idadeRecomendadaTexto: 'Esquema de 3 doses (0, 1 e 6 meses)',
            dataPrevista: dataAlvo ? formatarDataBR(dataAlvo) : undefined,
            motivo: 'Atualização do esquema básico contra Hepatite B.',
            prioridade: 3,
        });
    }

    // 4. PENTA (2, 4 e 6 meses — até 6 anos 11m, intervalo 60 dias)
    if (idadeAnos < 7) {
        const penta = obterDoses(historico, ['PENTA']);
        const marcosPenta = [2, 4, 6];
        if (penta.length < 3) {
            const mesAlvo = marcosPenta[penta.length];
            const dataMarco = adicionarMeses(nascimento, mesAlvo);
            const ultimaData = penta[penta.length - 1]?.dataObj || null;
            const dataIntervalo = ultimaData ? adicionarDias(ultimaData, 60) : null;
            const dataAlvo = maiorData(dataMarco, dataIntervalo);

            adicionar({
                codigo: 'PENTA',
                nome: 'Pentavalente (DTP+HB+Hib)',
                doseRecomendada: `${penta.length + 1}ª dose`,
                status: definirStatusPorData(dataAlvo, hoje),
                idadeRecomendadaTexto: `${mesAlvo} meses`,
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Proteção contra difteria, tétano, coqueluche, hepatite B e Hib.',
                prioridade: 2,
            });
        }
    }

    // 5. VIP - Poliomielite (2, 4, 6, 15 meses e 4 anos — até 4a 11m)
    if (idadeAnos < 5) {
        const vip = obterDoses(historico, ['VIP']);
        const marcosVip = [2, 4, 6, 15, 48];
        if (vip.length < 5) {
            const mesAlvo = marcosVip[vip.length];
            const dataMarco = adicionarMeses(nascimento, mesAlvo);
            const ultimaData = vip[vip.length - 1]?.dataObj || null;
            const dataIntervalo = ultimaData
                ? vip.length < 3
                    ? adicionarDias(ultimaData, 60)
                    : adicionarMeses(ultimaData, 6)
                : null;
            const dataAlvo = maiorData(dataMarco, dataIntervalo);
            const labelDose = vip.length < 3 ? `${vip.length + 1}ª dose` : `${vip.length - 2}º reforço`;

            adicionar({
                codigo: 'VIP',
                nome: 'Poliomielite Inativada (VIP)',
                doseRecomendada: labelDose,
                status: definirStatusPorData(dataAlvo, hoje),
                idadeRecomendadaTexto: mesAlvo < 24 ? `${mesAlvo} meses` : `${mesAlvo / 12} anos`,
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Prevenção da paralisia infantil (poliomielite).',
                prioridade: 2,
            });
        }
    }

    // 6. ROTAVÍRUS (2 e 4 meses — 1ª até 11m 29d, 2ª até 23m 29d, intervalo 60 dias)
    if (idadeMeses < 24) {
        const vrh = obterDoses(historico, ['VRH']);
        if (vrh.length === 0 && idadeMeses < 12) {
            const dataAlvo = adicionarMeses(nascimento, 2);
            adicionar({
                codigo: 'VRH',
                nome: 'Rotavírus Humano (VRH)',
                doseRecomendada: '1ª dose',
                status: definirStatusPorData(dataAlvo, hoje),
                idadeRecomendadaTexto: '2 meses',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Prevenção de gastroenterite grave por rotavírus.',
                prioridade: 2,
            });
        } else if (vrh.length === 1) {
            const dataMarco = adicionarMeses(nascimento, 4);
            const primeiraData = vrh[0]?.dataObj || null;
            const dataIntervalo = primeiraData ? adicionarDias(primeiraData, 60) : null;
            const dataAlvo = maiorData(dataMarco, dataIntervalo);

            adicionar({
                codigo: 'VRH',
                nome: 'Rotavírus Humano (VRH)',
                doseRecomendada: '2ª dose',
                status: definirStatusPorData(dataAlvo, hoje),
                idadeRecomendadaTexto: '4 meses',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Conclusão do esquema contra rotavírus.',
                prioridade: 2,
            });
        }
    }

    // 7. PNEUMOCÓCICA VPC 20 / VPC 10 (2m, 4m, reforço 12m; idosos >= 85 anos)
    const pneumo = obterDoses(historico, ['PNEUMO']);
    if (idadeAnos < 5) {
        const marcosPneumo = [2, 4, 12];
        const tomouApos12Meses = pneumo.some(
            d =>
                (d.dataObj && calcularIdadeEmMeses(nascimento, d.dataObj) >= 12) ||
                d.doseNorm.includes('unica') ||
                d.doseNorm.includes('reforc'),
        );

        if (pneumo.length < 3 && !tomouApos12Meses) {
            const mesAlvo = marcosPneumo[pneumo.length];
            const dataMarco = adicionarMeses(nascimento, mesAlvo);
            const ultimaData = pneumo[pneumo.length - 1]?.dataObj || null;
            const dataIntervalo = ultimaData ? adicionarDias(ultimaData, 60) : null;
            const dataAlvo = maiorData(dataMarco, dataIntervalo);

            const nomeVac =
                pneumo.length === 1 && idadeMeses < 12
                    ? 'Pneumocócica 10-valente (VPC 10)'
                    : 'Pneumocócica 20-valente (VPC 20)';
            const labelDose =
                idadeMeses >= 12 && pneumo.length === 0
                    ? 'Dose única'
                    : pneumo.length < 2
                      ? `${pneumo.length + 1}ª dose`
                      : 'Reforço';

            adicionar({
                codigo: 'PNEUMO',
                nome: nomeVac,
                doseRecomendada: labelDose,
                status: definirStatusPorData(dataAlvo, hoje),
                idadeRecomendadaTexto:
                    idadeMeses >= 12 && pneumo.length === 0 ? '12 meses a 4 anos' : `${mesAlvo} meses`,
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Proteção contra pneumonia, meningite e otite pneumocócica.',
                prioridade: 2,
            });
        }
    } else if (idadeAnos >= 85 && pneumo.length === 0) {
        adicionar({
            codigo: 'PNEUMO',
            nome: 'Pneumocócica 20-valente (VPC 20)',
            doseRecomendada: 'Dose única',
            status: 'pendente',
            idadeRecomendadaTexto: 'A partir de 85 anos',
            motivo: 'Prevenção de doenças pneumocócicas invasivas em idosos.',
            prioridade: 2,
        });
    }

    // 8. MENINGOCÓCICA C (3 e 5 meses) + MEN ACWY (12 meses e 11-14 anos)
    const menC = obterDoses(historico, ['MEN_C']);
    const menAcwy = obterDoses(historico, ['MEN_ACWY']);

    if (idadeMeses < 12 && menC.length < 2) {
        const mesAlvo = menC.length === 0 ? 3 : 5;
        const dataMarco = adicionarMeses(nascimento, mesAlvo);
        const ultimaData = menC[menC.length - 1]?.dataObj || null;
        const dataIntervalo = ultimaData ? adicionarDias(ultimaData, 60) : null;
        const dataAlvo = maiorData(dataMarco, dataIntervalo);

        adicionar({
            codigo: 'MEN_C',
            nome: 'Meningocócica C',
            doseRecomendada: `${menC.length + 1}ª dose`,
            status: definirStatusPorData(dataAlvo, hoje),
            idadeRecomendadaTexto: `${mesAlvo} meses`,
            dataPrevista: formatarDataBR(dataAlvo),
            motivo: 'Prevenção da meningite meningocócica sorogrupo C.',
            prioridade: 2,
        });
    }

    if (idadeAnos < 5 && menAcwy.length === 0) {
        const menCApos12m = menC.some(
            d => d.dataObj && calcularIdadeEmMeses(nascimento, d.dataObj) >= 12,
        );
        if (!menCApos12m) {
            const dataMarco = adicionarMeses(nascimento, 12);
            const ultimaMenC = menC[menC.length - 1]?.dataObj || null;
            const dataIntervalo = ultimaMenC ? adicionarDias(ultimaMenC, 60) : null;
            const dataAlvo = maiorData(dataMarco, dataIntervalo);

            adicionar({
                codigo: 'MEN_ACWY',
                nome: 'Meningocócica ACWY',
                doseRecomendada: 'Reforço (12 meses)',
                status: definirStatusPorData(dataAlvo, hoje),
                idadeRecomendadaTexto: '12 meses',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Reforço contra meningite sorogrupos A, C, W e Y.',
                prioridade: 3,
            });
        }
    } else if (idadeAnos >= 11 && idadeAnos <= 14) {
        const tomouNaAdolescencia = menAcwy.some(
            d => !d.dataObj || calcularIdadeEmMeses(nascimento, d.dataObj) >= 132,
        );
        if (!tomouNaAdolescencia) {
            adicionar({
                codigo: 'MEN_ACWY',
                nome: 'Meningocócica ACWY',
                doseRecomendada: 'Dose única / Reforço',
                status: 'pendente',
                idadeRecomendadaTexto: '11 a 14 anos',
                motivo: 'Proteção contra doença meningocócica na adolescência.',
                prioridade: 3,
            });
        }
    }

    // 9. FEBRE AMARELA (9 meses e reforço 4 anos; 5-59 anos 1 dose a partir dos 5 anos ou 2 antes)
    if (!isGestante && idadeAnos < 60) {
        const vfa = obterDoses(historico, ['VFA']);
        if (idadeAnos < 5) {
            if (vfa.length === 0) {
                const dataAlvo = adicionarMeses(nascimento, 9);
                adicionar({
                    codigo: 'VFA',
                    nome: 'Febre Amarela',
                    doseRecomendada: '1ª dose',
                    status: definirStatusPorData(dataAlvo, hoje),
                    idadeRecomendadaTexto: '9 meses',
                    dataPrevista: formatarDataBR(dataAlvo),
                    motivo: 'Prevenção contra febre amarela.',
                    prioridade: 3,
                });
            } else if (vfa.length === 1) {
                const dataMarco = adicionarAnos(nascimento, 4);
                const primeiraData = vfa[0]?.dataObj || null;
                const dataIntervalo = primeiraData ? adicionarDias(primeiraData, 30) : null;
                const dataAlvo = maiorData(dataMarco, dataIntervalo);

                adicionar({
                    codigo: 'VFA',
                    nome: 'Febre Amarela',
                    doseRecomendada: 'Reforço',
                    status: definirStatusPorData(dataAlvo, hoje),
                    idadeRecomendadaTexto: '4 anos',
                    dataPrevista: formatarDataBR(dataAlvo),
                    motivo: 'Reforço definitivo contra febre amarela.',
                    prioridade: 3,
                });
            }
        } else {
            const tomouApos5Anos = vfa.some(
                d => !d.dataObj || calcularIdadeEmMeses(nascimento, d.dataObj) >= 60,
            );
            const esquemaCompleto = vfa.length >= 2 || tomouApos5Anos;

            if (!esquemaCompleto) {
                const primeiraData = vfa[0]?.dataObj || null;
                const dataIntervalo = primeiraData ? adicionarDias(primeiraData, 30) : null;
                const status = dataIntervalo ? definirStatusPorData(dataIntervalo, hoje) : 'atrasada';

                adicionar({
                    codigo: 'VFA',
                    nome: 'Febre Amarela',
                    doseRecomendada: vfa.length === 1 ? 'Dose de reforço' : 'Dose única',
                    status,
                    idadeRecomendadaTexto: '5 a 59 anos',
                    dataPrevista: dataIntervalo ? formatarDataBR(dataIntervalo) : undefined,
                    motivo:
                        vfa.length === 1
                            ? 'Reforço recomendado para quem recebeu apenas 1 dose antes dos 5 anos.'
                            : 'Sem registro de vacinação contra febre amarela.',
                    prioridade: 4,
                });
            }
        }
    }

    // 10. TRÍPLICE VIRAL - SCR (12m e 15m; até 29 anos: 2 doses; 30-59 anos: 1 dose)
    if (!isGestante && idadeAnos < 60) {
        const scr = obterDoses(historico, ['SCR']);
        const dosesNecessarias = idadeAnos >= 30 ? 1 : 2;
        if (scr.length < dosesNecessarias) {
            const mesAlvo = scr.length === 0 ? 12 : 15;
            const dataMarco = adicionarMeses(nascimento, mesAlvo);
            const ultimaData = scr[scr.length - 1]?.dataObj || null;
            const dataIntervalo = ultimaData ? adicionarDias(ultimaData, 30) : null;

            const dataAlvo =
                idadeAnos < 2
                    ? maiorData(dataMarco, dataIntervalo)
                    : dataIntervalo;

            const status: StatusVacina = dataAlvo
                ? definirStatusPorData(dataAlvo, hoje)
                : 'atrasada';

            adicionar({
                codigo: 'SCR',
                nome: 'Tríplice Viral (SCR)',
                doseRecomendada: dosesNecessarias === 1 ? 'Dose única' : `${scr.length + 1}ª dose`,
                status,
                idadeRecomendadaTexto: idadeAnos < 2 ? `${mesAlvo} meses` : 'Atualização (até 59 anos)',
                dataPrevista: dataAlvo ? formatarDataBR(dataAlvo) : undefined,
                motivo: 'Proteção contra sarampo, caxumba e rubéola.',
                prioridade: 3,
            });
        }
    }

    // 11. DTP (reforços aos 15 meses e 4 anos — até 6a 11m, intervalo de 6 meses)
    if (idadeAnos < 7) {
        const dtp = obterDoses(historico, ['DTP']);
        const penta = obterDoses(historico, ['PENTA']);
        const marcosDtp = [15, 48];
        if (dtp.length < 2) {
            const mesAlvo = marcosDtp[dtp.length];
            const dataMarco = adicionarMeses(nascimento, mesAlvo);
            const dataRefAnterior =
                dtp.length > 0
                    ? dtp[dtp.length - 1]?.dataObj || null
                    : penta.length >= 3
                      ? penta[penta.length - 1]?.dataObj || null
                      : null;
            const dataIntervalo = dataRefAnterior ? adicionarMeses(dataRefAnterior, 6) : null;
            const dataAlvo = maiorData(dataMarco, dataIntervalo);

            adicionar({
                codigo: 'DTP',
                nome: 'DTP (Tríplice Bacteriana)',
                doseRecomendada: `${dtp.length + 1}º reforço`,
                status: definirStatusPorData(dataAlvo, hoje),
                idadeRecomendadaTexto: mesAlvo === 15 ? '15 meses' : '4 anos',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Reforço contra difteria, tétano e coqueluche.',
                prioridade: 3,
            });
        }
    }

    // 12. VARICELA (15 meses e 4 anos — até 6a 11m, intervalo de 3 meses entre doses)
    if (!isGestante && idadeAnos < 7) {
        const vz = obterDoses(historico, ['VZ']);
        const marcosVz = [15, 48];
        if (vz.length < 2) {
            const mesAlvo = marcosVz[vz.length];
            const dataMarco = adicionarMeses(nascimento, mesAlvo);
            const primeiraData = vz[0]?.dataObj || null;
            const dataIntervalo = primeiraData ? adicionarMeses(primeiraData, 3) : null;
            const dataAlvo = maiorData(dataMarco, dataIntervalo);

            adicionar({
                codigo: 'VZ',
                nome: 'Varicela (Catapora)',
                doseRecomendada: `${vz.length + 1}ª dose`,
                status: definirStatusPorData(dataAlvo, hoje),
                idadeRecomendadaTexto: mesAlvo === 15 ? '15 meses' : '4 anos',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Prevenção da varicela (catapora).',
                prioridade: 3,
            });
        }
    }

    // 13. HEPATITE A (15 meses — dose única até 4a 11m)
    if (idadeAnos < 5) {
        const ha = obterDoses(historico, ['HA']);
        if (ha.length === 0) {
            const dataAlvo = adicionarMeses(nascimento, 15);
            adicionar({
                codigo: 'HA',
                nome: 'Hepatite A',
                doseRecomendada: 'Dose única',
                status: definirStatusPorData(dataAlvo, hoje),
                idadeRecomendadaTexto: '15 meses',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Prevenção contra Hepatite A.',
                prioridade: 3,
            });
        }
    }

    // 14. HPV4 (9 a 14 anos + resgate 15 a 19 anos — dose única)
    if (!isGestante && idadeAnos >= 9 && idadeAnos <= 19) {
        const hpv = obterDoses(historico, ['HPV4']);
        if (hpv.length === 0) {
            adicionar({
                codigo: 'HPV4',
                nome: 'HPV Quadrivalente (HPV4)',
                doseRecomendada: 'Dose única',
                status: idadeAnos >= 15 ? 'atrasada' : 'pendente',
                idadeRecomendadaTexto: idadeAnos <= 14 ? '9 a 14 anos' : 'Resgate (15 a 19 anos)',
                motivo: 'Prevenção contra infecções pelo HPV e cânceres associados.',
                prioridade: 3,
            });
        }
    }

    // 15. DENGUE - DNG4 (10 a 14 anos — 2 doses com intervalo de 3 meses)
    if (!isGestante && idadeAnos >= 10 && idadeAnos <= 14) {
        const dng = obterDoses(historico, ['DNG4']);
        if (dng.length === 0) {
            adicionar({
                codigo: 'DNG4',
                nome: 'Dengue (DNG4)',
                doseRecomendada: '1ª dose',
                status: 'pendente',
                idadeRecomendadaTexto: '10 a 14 anos',
                motivo: 'Prevenção contra dengue (sorotipos 1, 2, 3 e 4).',
                prioridade: 3,
            });
        } else if (dng.length === 1) {
            const dataPrimeira = dng[0].dataObj || hoje;
            const dataSegunda = adicionarMeses(dataPrimeira, 3);
            adicionar({
                codigo: 'DNG4',
                nome: 'Dengue (DNG4)',
                doseRecomendada: '2ª dose',
                status: definirStatusPorData(dataSegunda, hoje),
                idadeRecomendadaTexto: '3 meses após a 1ª dose',
                dataPrevista: formatarDataBR(dataSegunda),
                motivo: 'Conclusão do esquema contra dengue.',
                prioridade: 2,
            });
        }
    }

    // 16. dT - DUPLA ADULTO (a partir de 7 anos: 3 doses intervalo 60 dias; reforço a cada 10 anos)
    if (idadeAnos >= 7) {
        const dtTodas = obterDoses(historico, ['DT', 'DTP', 'PENTA', 'DTPA']);
        const possuiReforco = dtTodas.some(d => d.doseNorm.includes('reforc'));
        const esquemaBasicoCompleto = dtTodas.length >= 3 || possuiReforco;

        if (!esquemaBasicoCompleto) {
            const ultimaData = dtTodas[dtTodas.length - 1]?.dataObj || null;
            const dataAlvo = ultimaData ? adicionarDias(ultimaData, 60) : null;
            const status: StatusVacina = dataAlvo
                ? definirStatusPorData(dataAlvo, hoje)
                : 'atrasada';

            adicionar({
                codigo: 'DT',
                nome: 'Dupla Adulto (dT)',
                doseRecomendada: `${dtTodas.length + 1}ª dose`,
                status,
                idadeRecomendadaTexto: 'Esquema básico (3 doses)',
                dataPrevista: dataAlvo ? formatarDataBR(dataAlvo) : undefined,
                motivo: 'Proteção contra difteria e tétano.',
                prioridade: 3,
            });
        } else {
            const ultima = dtTodas[dtTodas.length - 1]?.dataObj;
            if (ultima) {
                const proximoReforco = adicionarAnos(ultima, 10);
                adicionar({
                    codigo: 'DT',
                    nome: 'Dupla Adulto (dT)',
                    doseRecomendada: 'Reforço (a cada 10 anos)',
                    status: definirStatusPorData(proximoReforco, hoje),
                    idadeRecomendadaTexto: 'A cada 10 anos',
                    dataPrevista: formatarDataBR(proximoReforco),
                    motivo: 'Reforço periódico contra difteria e tétano.',
                    prioridade: 3,
                });
            }
        }
    }

    // 17. INFLUENZA (anual para crianças 6m-5a, gestantes e idosos >= 60 anos)
    const elegivelInfluenza = (idadeMeses >= 6 && idadeAnos < 6) || isGestante || idadeAnos >= 60;
    if (elegivelInfluenza) {
        const inf = obterDoses(historico, ['INFLUENZA']);
        const tomouEsteAno = inf.some(d => {
            const ref = d.dataObj || d.criadoEmObj;
            return ref && ref.getFullYear() === hoje.getFullYear();
        });
        if (!tomouEsteAno) {
            adicionar({
                codigo: 'INFLUENZA',
                nome: 'Influenza (Gripe)',
                doseRecomendada: 'Dose anual',
                status: 'pendente',
                idadeRecomendadaTexto: 'Anual (temporada)',
                motivo: 'Proteção anual contra cepas circulantes do vírus Influenza.',
                prioridade: 2,
            });
        }
    }

    // 18. COVID-19 (crianças 6m-4a: 3 doses 6/7/9m; gestantes: 1 dose; idosos >=60: a cada 6 meses)
    const covid = obterDoses(historico, ['COVID']);
    if (idadeMeses >= 6 && idadeAnos < 5 && covid.length < 3) {
        const marcosCovid = [6, 7, 9];
        const mesAlvo = marcosCovid[covid.length];
        const dataMarco = adicionarMeses(nascimento, mesAlvo);
        const ultimaData = covid[covid.length - 1]?.dataObj || null;
        const dataIntervalo = ultimaData
            ? adicionarDias(ultimaData, covid.length === 1 ? 28 : 56)
            : null;
        const dataAlvo = maiorData(dataMarco, dataIntervalo);

        adicionar({
            codigo: 'COVID',
            nome: 'Covid-19',
            doseRecomendada: `${covid.length + 1}ª dose`,
            status: definirStatusPorData(dataAlvo, hoje),
            idadeRecomendadaTexto: `${mesAlvo} meses`,
            dataPrevista: formatarDataBR(dataAlvo),
            motivo: 'Prevenção das formas graves de Covid-19.',
            prioridade: 3,
        });
    } else if (idadeAnos >= 60) {
        const ultimoItem = covid[covid.length - 1];
        const ultimaCovid = ultimoItem?.dataObj || ultimoItem?.criadoEmObj || null;
        const proximaCovid = ultimaCovid ? adicionarMeses(ultimaCovid, 6) : hoje;
        adicionar({
            codigo: 'COVID',
            nome: 'Covid-19',
            doseRecomendada: 'Dose periódica (a cada 6 meses)',
            status: ultimaCovid ? definirStatusPorData(proximaCovid, hoje) : 'pendente',
            idadeRecomendadaTexto: 'A cada 6 meses (60+ anos)',
            dataPrevista: formatarDataBR(proximaCovid),
            motivo: 'Reforço semestral contra formas graves de Covid-19.',
            prioridade: 2,
        });
    } else if (isGestante) {
        const ultimoItem = covid[covid.length - 1];
        const ultimaCovid = ultimoItem?.dataObj || ultimoItem?.criadoEmObj || null;
        const maisDe6Meses =
            !ultimaCovid || hoje.getTime() - ultimaCovid.getTime() >= 180 * 86400000;
        if (maisDe6Meses) {
            adicionar({
                codigo: 'COVID',
                nome: 'Covid-19',
                doseRecomendada: '1 dose na gestação',
                status: 'pendente',
                idadeRecomendadaTexto: 'Durante a gestação',
                motivo: 'Proteção contra formas graves de Covid-19 na gravidez.',
                prioridade: 2,
            });
        }
    }

    const pesoPendente: Record<StatusVacina, number> = { atrasada: 0, pendente: 1, proxima: 2 };
    pendentes.sort((a, b) => {
        if (pesoPendente[a.status] !== pesoPendente[b.status]) {
            return pesoPendente[a.status] - pesoPendente[b.status];
        }
        const diffData = timestampPrevisto(a) - timestampPrevisto(b);
        if (diffData !== 0) return diffData;
        return a.prioridade - b.prioridade;
    });

    futuras.sort((a, b) => {
        const diffData = timestampPrevisto(a) - timestampPrevisto(b);
        if (diffData !== 0) return diffData;
        return a.prioridade - b.prioridade;
    });

    const proximaVacina = pendentes[0] || futuras[0] || null;

    return {
        proximaVacina,
        pendentes,
        futuras,
    };
}

// ---------------- CHECKLIST SIMPLIFICADO (REAPROVEITA O MOTOR ACIMA) ----------------

const METADADOS_OFICIAIS_SUS: Record<
    string,
    { vacinaSusId: string; sigla: string; nome: string }
> = {
    BCG: { vacinaSusId: 'bcg', sigla: 'BCG', nome: 'Vacina BCG (atenuada)' },
    HB: { vacinaSusId: 'hb', sigla: 'HB', nome: 'Hepatite B (recombinante)' },
    PENTA: { vacinaSusId: 'penta', sigla: 'Penta', nome: 'Pentavalente (DTP+HB+Hib)' },
    VIP: { vacinaSusId: 'vip', sigla: 'VIP', nome: 'Poliomielite 1, 2 e 3 (inativada)' },
    VRH: { vacinaSusId: 'vrh', sigla: 'VRH', nome: 'Rotavírus Humano G1P[8]' },
    PNEUMO: { vacinaSusId: 'vpc20', sigla: 'VPC 20', nome: 'Pneumocócica 20-valente (conjugada)' },
    MEN_C: { vacinaSusId: 'menc', sigla: 'Men C', nome: 'Meningocócica C (conjugada)' },
    MEN_ACWY: { vacinaSusId: 'menacwy', sigla: 'Men ACWY', nome: 'Meningocócica ACWY (conjugada)' },
    INFLUENZA: { vacinaSusId: 'influenza', sigla: 'INF3', nome: 'Influenza Trivalente (Gripe)' },
    COVID: { vacinaSusId: 'covid19', sigla: 'Covid-19', nome: 'Vacina Covid-19 (RNAm)' },
    VFA: { vacinaSusId: 'vfa', sigla: 'VFA', nome: 'Febre Amarela (atenuada)' },
    SCR: { vacinaSusId: 'scr', sigla: 'SCR', nome: 'Tríplice Viral (Sarampo, Caxumba e Rubéola)' },
    DTP: { vacinaSusId: 'dtp', sigla: 'DTP', nome: 'Tríplice Bacteriana (DTP)' },
    VZ: { vacinaSusId: 'vz', sigla: 'VZ', nome: 'Varicela Monovalente (Catapora)' },
    HA: { vacinaSusId: 'ha', sigla: 'HA', nome: 'Hepatite A (inativada)' },
    HPV4: { vacinaSusId: 'hpv4', sigla: 'HPV4', nome: 'HPV Quadrivalente (6, 11, 16 e 18)' },
    DNG4: { vacinaSusId: 'dng4', sigla: 'DNG4', nome: 'Vacina Dengue 1, 2, 3 e 4 (atenuada)' },
    DT: { vacinaSusId: 'dt', sigla: 'dT', nome: 'Dupla Adulto (Difteria e Tétano)' },
    DTPA: { vacinaSusId: 'dtpa', sigla: 'dTpa', nome: 'Tríplice Bacteriana Acelular (dTpa)' },
    VVSR: { vacinaSusId: 'vvsr', sigla: 'VVSR', nome: 'Vírus Sincicial Respiratório A e B' },
};

function resolverMetadadosSus(sug: SugestaoVacina) {
    if (sug.codigo === 'PNEUMO' && sug.nome.includes('10-valente')) {
        return {
            vacinaSusId: 'vpc10',
            sigla: 'VPC 10',
            nome: 'Pneumocócica 10-valente (conjugada)',
        };
    }

    return (
        METADADOS_OFICIAIS_SUS[sug.codigo] || {
            vacinaSusId: null,
            sigla: sug.codigo,
            nome: sug.nome,
        }
    );
}

function calcularDataSimuladaDose(
    sug: SugestaoVacina,
    nascimento: Date,
    hoje: Date,
): Date {
    if (sug.codigo === 'PNEUMO' && sug.doseRecomendada === 'Dose única') {
        return hoje;
    }

    if (sug.codigo === 'DT' && normalizarTexto(sug.doseRecomendada).includes('reforc')) {
        return hoje;
    }

    const prevista = parseData(sug.dataPrevista);
    if (prevista && prevista.getTime() <= hoje.getTime()) {
        return prevista;
    }

    // Doses sem dataPrevista fixa (atualizações em atraso): posiciona no marco inicial
    // do esquema para que doses subsequentes sejam avaliadas respeitando os intervalos reais.
    if (sug.codigo === 'HB') {
        return nascimento;
    }
    if (sug.codigo === 'SCR') {
        const marco = adicionarMeses(nascimento, 12);
        return marco.getTime() <= hoje.getTime() ? marco : hoje;
    }
    if (sug.codigo === 'DT') {
        // Esquema infantil básico encerra aos 4 anos; reforço periódico ocorre aos 14 anos e a cada 10 anos
        const marco = adicionarAnos(nascimento, 4);
        return marco.getTime() <= hoje.getTime() ? marco : hoje;
    }
    if (sug.codigo === 'DNG4') {
        const marco = adicionarAnos(nascimento, 10);
        return marco.getTime() <= hoje.getTime() ? marco : hoje;
    }

    return hoje;
}

/**
 * Gera a lista de vacinas e doses que já deveriam ter sido aplicadas até a idade atual
 * (sem incluir doses futuras), reaproveitando integralmente calcularProximasVacinas.
 * Nenhum item retornado é considerado tomado até que o usuário o selecione.
 */
export function gerarChecklistHistoricoSugerido(
    perfil: PerfilCalculo,
    historicoExistente: VacinaHistorico[] = [],
): ItemChecklistVacinal[] {
    const hoje = zerarHora(new Date());
    const nascimento = parseData(perfil.dataNascimento);
    if (!nascimento) return [];

    const historicoSimulado: VacinaHistorico[] = [...historicoExistente];
    const itens: ItemChecklistVacinal[] = [];
    const chavesAdicionadas = new Set<string>();

    for (let passo = 0; passo < 8; passo++) {
        const { pendentes } = calcularProximasVacinas(perfil, historicoSimulado);

        const novas = pendentes.filter(sug => {
            const chave = `${sug.codigo}::${sug.doseRecomendada}`;
            return !chavesAdicionadas.has(chave);
        });

        if (novas.length === 0) break;

        for (const sug of novas) {
            const chave = `${sug.codigo}::${sug.doseRecomendada}`;
            chavesAdicionadas.add(chave);

            const meta = resolverMetadadosSus(sug);
            itens.push({
                chave,
                codigo: sug.codigo,
                vacinaSusId: meta.vacinaSusId,
                sigla: meta.sigla,
                nome: meta.nome,
                doseRecomendada: sug.doseRecomendada,
                idadeRecomendadaTexto: sug.idadeRecomendadaTexto,
                motivo: sug.motivo,
                statusOriginal: sug.status,
            });

            const dataSimulada = calcularDataSimuladaDose(sug, nascimento, hoje);
            historicoSimulado.push({
                nome: meta.nome,
                dose: sug.doseRecomendada,
                dataAplicacao: formatarDataBR(dataSimulada),
                criadoEm: formatarDataBR(hoje),
                vacinaOficialSus: true,
                codigoSus: sug.codigo,
            });
        }
    }

    return itens;
}
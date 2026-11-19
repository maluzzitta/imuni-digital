export type PerfilCalculo = {
    dataNascimento: string; // "DD/MM/AAAA"
    sexo?: string;          // "Feminino" | "Masculino" 
    gestante?: boolean;
};

export type VacinaHistorico = {
    id?: string;
    nome: string;
    dataAplicacao?: string; // "DD/MM/AAAA"
    dose?: string;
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

// ---------------- UTILITÁRIOS DE DATA E TEXTO ----------------

function parseData(dataStr?: string): Date | null {
    if (!dataStr) return null;
    const limpa = dataStr.trim();

    if (/^\d{2}\/\d{2}\/\d{4}$/.test(limpa)) {
        const [d, m, a] = limpa.split('/').map(Number);
        return new Date(a, m - 1, d);
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(limpa)) {
        const [a, m, d] = limpa.slice(0, 10).split('-').map(Number);
        return new Date(a, m - 1, d);
    }
    return null;
}

function formatarDataBR(data: Date): string {
    const d = String(data.getDate()).padStart(2, '0');
    const m = String(data.getMonth() + 1).padStart(2, '0');
    const a = data.getFullYear();
    return `${d}/${m}/${a}`;
}

function adicionarMeses(base: Date, meses: number): Date {
    const copia = new Date(base.getTime());
    copia.setMonth(copia.getMonth() + meses);
    return copia;
}

function adicionarAnos(base: Date, anos: number): Date {
    const copia = new Date(base.getTime());
    copia.setFullYear(copia.getFullYear() + anos);
    return copia;
}

function calcularIdadeEmMeses(nascimento: Date, hoje: Date): number {
    let meses = (hoje.getFullYear() - nascimento.getFullYear()) * 12;
    meses += hoje.getMonth() - nascimento.getMonth();
    if (hoje.getDate() < nascimento.getDate()) {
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

// Agrupa variações de nomes (manual e OCR) no código oficial do CNV 2026
function identificarCodigoVacina(nome: string): string {
    const n = normalizarTexto(nome);

    if (n.includes('dtpa') || n.includes('triplice bacteriana acelular')) return 'DTPA';
    if (n.includes('vvsr') || n.includes('sincicial') || n.includes('vsr')) return 'VVSR';
    if (n.includes('penta')) return 'PENTA';
    if (n.includes('hepatite b') || n === 'hb') return 'HB';
    if (n.includes('hepatite a') || n === 'ha') return 'HA';
    if (n.includes('bcg')) return 'BCG';
    if (n.includes('vip') || n.includes('vop') || n.includes('polio')) return 'VIP';
    if (n.includes('rotavirus') || n.includes('vrh')) return 'VRH';
    if (n.includes('pneumo') || n.includes('vpc')) return 'PNEUMO';
    if (n.includes('acwy')) return 'MEN_ACWY';
    if (n.includes('meningo') || n.includes('men c') || n.includes('menc')) return 'MEN_C';
    if (n.includes('influenza') || n.includes('gripe') || n.includes('inf3')) return 'INFLUENZA';
    if (n.includes('covid') || n.includes('pfizer') || n.includes('coronavac') || n.includes('astrazeneca')) return 'COVID';
    if (n.includes('febre amarela') || n.includes('vfa')) return 'VFA';
    if (n.includes('triplice viral') || n.includes('tetraviral') || n.includes('scr') || n.includes('sarampo')) return 'SCR';
    if (n.includes('dtp') && !n.includes('dtpa')) return 'DTP';
    if (n.includes('varicela') || n.includes('catapora') || n === 'vz') return 'VZ';
    if (n.includes('hpv')) return 'HPV4';
    if (n.includes('dengue') || n.includes('dng4')) return 'DNG4';
    if (n.includes('dupla adulto') || n.includes('tetano') || n === 'dt') return 'DT';

    return 'OUTRA';
}

function obterDoses(historico: VacinaHistorico[], codigos: string[]) {
    return historico
        .filter(v => codigos.includes(identificarCodigoVacina(v.nome)))
        .map(v => ({
            ...v,
            dataObj: parseData(v.dataAplicacao),
        }))
        .sort((a, b) => (a.dataObj?.getTime() || 0) - (b.dataObj?.getTime() || 0));
}

// ---------------- MOTOR PRINCIPAL (CNV 2026) ----------------

export function calcularProximasVacinas(
    perfil: PerfilCalculo,
    historico: VacinaHistorico[],
): ResultadoCalculoVacinal {
    const hoje = new Date();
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

    // 1. GESTANTE (dTpa, VVSR, Influenza, Covid-19)
    if (isGestante) {
        const dtpaDoses = obterDoses(historico, ['DTPA']);
        const ultimaDtpa = dtpaDoses[dtpaDoses.length - 1]?.dataObj;
        const tomouDtpaRecente = ultimaDtpa && (hoje.getTime() - ultimaDtpa.getTime()) < 270 * 86400000;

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
        const ultimaVvsr = vvsrDoses[vvsrDoses.length - 1]?.dataObj;
        const tomouVvsrRecente = ultimaVvsr && (hoje.getTime() - ultimaVvsr.getTime()) < 270 * 86400000;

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
                status: idadeMeses > 1 ? 'atrasada' : 'pendente',
                idadeRecomendadaTexto: 'Ao nascer',
                dataPrevista: formatarDataBR(nascimento),
                motivo: 'Prevenção das formas graves de tuberculose.',
                prioridade: 1,
            });
        }
    }

    // 3. HEPATITE B (ao nascer; <7 anos via Penta; >=7 anos 3 doses HB)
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
        adicionar({
            codigo: 'HB',
            nome: 'Hepatite B',
            doseRecomendada: `${dosesHB.length + 1}ª dose`,
            status: 'atrasada',
            idadeRecomendadaTexto: 'Esquema de 3 doses (0, 1 e 6 meses)',
            motivo: 'Atualização do esquema básico contra Hepatite B.',
            prioridade: 3,
        });
    }

    // 4. PENTA (2, 4 e 6 meses — até 6 anos 11m)
    if (idadeAnos < 7) {
        const penta = obterDoses(historico, ['PENTA']);
        const marcosPenta = [2, 4, 6];
        if (penta.length < 3) {
            const mesAlvo = marcosPenta[penta.length];
            const dataAlvo = adicionarMeses(nascimento, mesAlvo);
            adicionar({
                codigo: 'PENTA',
                nome: 'Pentavalente (DTP+HB+Hib)',
                doseRecomendada: `${penta.length + 1}ª dose`,
                status: idadeMeses > mesAlvo ? 'atrasada' : idadeMeses === mesAlvo ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: `${mesAlvo} meses`,
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Proteção contra difteria, tétano, coqueluche, hepatite B e Hib.',
                prioridade: idadeMeses >= mesAlvo ? 2 : 10 + mesAlvo,
            });
        }
    }

    // 5. VIP - Poliomielite (2, 4, 6, 15 meses e 4 anos — até 4a 11m)
    if (idadeAnos < 5) {
        const vip = obterDoses(historico, ['VIP']);
        const marcosVip = [2, 4, 6, 15, 48];
        if (vip.length < 5) {
            const mesAlvo = marcosVip[vip.length];
            const dataAlvo = adicionarMeses(nascimento, mesAlvo);
            const labelDose = vip.length < 3 ? `${vip.length + 1}ª dose` : `${vip.length - 2}º reforço`;
            adicionar({
                codigo: 'VIP',
                nome: 'Poliomielite Inativada (VIP)',
                doseRecomendada: labelDose,
                status: idadeMeses > mesAlvo ? 'atrasada' : idadeMeses === mesAlvo ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: mesAlvo < 24 ? `${mesAlvo} meses` : `${mesAlvo / 12} anos`,
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Prevenção da paralisia infantil (poliomielite).',
                prioridade: idadeMeses >= mesAlvo ? 2 : 10 + mesAlvo,
            });
        }
    }

    // 6. ROTAVÍRUS (2 e 4 meses — 1ª até 11m, 2ª até 23m)
    if (idadeMeses < 24) {
        const vrh = obterDoses(historico, ['VRH']);
        if (vrh.length === 0 && idadeMeses < 12) {
            const dataAlvo = adicionarMeses(nascimento, 2);
            adicionar({
                codigo: 'VRH',
                nome: 'Rotavírus Humano (VRH)',
                doseRecomendada: '1ª dose',
                status: idadeMeses > 2 ? 'atrasada' : idadeMeses === 2 ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: '2 meses',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Prevenção de gastroenterite grave por rotavírus.',
                prioridade: idadeMeses >= 2 ? 2 : 12,
            });
        } else if (vrh.length === 1) {
            const dataAlvo = adicionarMeses(nascimento, 4);
            adicionar({
                codigo: 'VRH',
                nome: 'Rotavírus Humano (VRH)',
                doseRecomendada: '2ª dose',
                status: idadeMeses > 4 ? 'atrasada' : idadeMeses === 4 ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: '4 meses',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Conclusão do esquema contra rotavírus.',
                prioridade: idadeMeses >= 4 ? 2 : 14,
            });
        }
    }

    // 7. PNEUMOCÓCICA VPC 20 / VPC 10 (2m, 4m, reforço 12m; idosos >= 85 anos)
    const pneumo = obterDoses(historico, ['PNEUMO']);
    if (idadeAnos < 5) {
        const marcosPneumo = [2, 4, 12];
        if (pneumo.length < 3) {
            const mesAlvo = marcosPneumo[pneumo.length];
            const dataAlvo = adicionarMeses(nascimento, mesAlvo);
            const nomeVac = pneumo.length === 1 ? 'Pneumocócica 10-valente (VPC 10)' : 'Pneumocócica 20-valente (VPC 20)';
            const labelDose = pneumo.length < 2 ? `${pneumo.length + 1}ª dose` : 'Reforço';
            adicionar({
                codigo: 'PNEUMO',
                nome: nomeVac,
                doseRecomendada: labelDose,
                status: idadeMeses > mesAlvo ? 'atrasada' : idadeMeses === mesAlvo ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: `${mesAlvo} meses`,
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Proteção contra pneumonia, meningite e otite pneumocócica.',
                prioridade: idadeMeses >= mesAlvo ? 2 : 10 + mesAlvo,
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
        const dataAlvo = adicionarMeses(nascimento, mesAlvo);
        adicionar({
            codigo: 'MEN_C',
            nome: 'Meningocócica C',
            doseRecomendada: `${menC.length + 1}ª dose`,
            status: idadeMeses > mesAlvo ? 'atrasada' : idadeMeses === mesAlvo ? 'pendente' : 'proxima',
            idadeRecomendadaTexto: `${mesAlvo} meses`,
            dataPrevista: formatarDataBR(dataAlvo),
            motivo: 'Prevenção da meningite meningocócica sorogrupo C.',
            prioridade: idadeMeses >= mesAlvo ? 2 : 10 + mesAlvo,
        });
    }

    if (idadeAnos < 5 && menAcwy.length === 0) {
        const dataAlvo = adicionarMeses(nascimento, 12);
        adicionar({
            codigo: 'MEN_ACWY',
            nome: 'Meningocócica ACWY',
            doseRecomendada: 'Reforço (12 meses)',
            status: idadeMeses > 12 ? 'atrasada' : idadeMeses === 12 ? 'pendente' : 'proxima',
            idadeRecomendadaTexto: '12 meses',
            dataPrevista: formatarDataBR(dataAlvo),
            motivo: 'Reforço contra meningite sorogrupos A, C, W e Y.',
            prioridade: idadeMeses >= 12 ? 3 : 22,
        });
    } else if (idadeAnos >= 11 && idadeAnos <= 14) {
        const tomouNaAdolescencia = menAcwy.some(d => d.dataObj && calcularIdadeEmMeses(nascimento, d.dataObj) >= 132);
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

    // 9. FEBRE AMARELA (9 meses e reforço 4 anos; 5-59 anos 1 dose se nunca tomou)
    if (!isGestante && idadeAnos < 60) {
        const vfa = obterDoses(historico, ['VFA']);
        if (idadeAnos < 5) {
            if (vfa.length === 0) {
                const dataAlvo = adicionarMeses(nascimento, 9);
                adicionar({
                    codigo: 'VFA',
                    nome: 'Febre Amarela',
                    doseRecomendada: '1ª dose',
                    status: idadeMeses > 9 ? 'atrasada' : idadeMeses === 9 ? 'pendente' : 'proxima',
                    idadeRecomendadaTexto: '9 meses',
                    dataPrevista: formatarDataBR(dataAlvo),
                    motivo: 'Prevenção contra febre amarela.',
                    prioridade: idadeMeses >= 9 ? 3 : 19,
                });
            } else if (vfa.length === 1) {
                const dataAlvo = adicionarAnos(nascimento, 4);
                adicionar({
                    codigo: 'VFA',
                    nome: 'Febre Amarela',
                    doseRecomendada: 'Reforço',
                    status: idadeAnos >= 4 ? 'pendente' : 'proxima',
                    idadeRecomendadaTexto: '4 anos',
                    dataPrevista: formatarDataBR(dataAlvo),
                    motivo: 'Reforço definitivo contra febre amarela.',
                    prioridade: idadeAnos >= 4 ? 3 : 58,
                });
            }
        } else if (vfa.length === 0) {
            adicionar({
                codigo: 'VFA',
                nome: 'Febre Amarela',
                doseRecomendada: 'Dose única',
                status: 'atrasada',
                idadeRecomendadaTexto: '5 a 59 anos',
                motivo: 'Sem registro de vacinação contra febre amarela.',
                prioridade: 4,
            });
        }
    }

    // 10. TRÍPLICE VIRAL - SCR (12m e 15m; até 29 anos: 2 doses; 30-59 anos: 1 dose)
    if (!isGestante && idadeAnos < 60) {
        const scr = obterDoses(historico, ['SCR']);
        const dosesNecessarias = idadeAnos >= 30 ? 1 : 2;
        if (scr.length < dosesNecessarias) {
            const mesAlvo = scr.length === 0 ? 12 : 15;
            const dataAlvo = adicionarMeses(nascimento, mesAlvo);
            adicionar({
                codigo: 'SCR',
                nome: 'Tríplice Viral (SCR)',
                doseRecomendada: dosesNecessarias === 1 ? 'Dose única' : `${scr.length + 1}ª dose`,
                status: idadeMeses > mesAlvo ? 'atrasada' : idadeMeses === mesAlvo ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: idadeAnos < 2 ? `${mesAlvo} meses` : 'Atualização (até 59 anos)',
                dataPrevista: idadeMeses < mesAlvo ? formatarDataBR(dataAlvo) : undefined,
                motivo: 'Proteção contra sarampo, caxumba e rubéola.',
                prioridade: idadeMeses >= mesAlvo ? 3 : 10 + mesAlvo,
            });
        }
    }

    // 11. DTP (reforços aos 15 meses e 4 anos — até 6a 11m)
    if (idadeAnos < 7) {
        const dtp = obterDoses(historico, ['DTP']);
        const marcosDtp = [15, 48];
        if (dtp.length < 2) {
            const mesAlvo = marcosDtp[dtp.length];
            const dataAlvo = adicionarMeses(nascimento, mesAlvo);
            adicionar({
                codigo: 'DTP',
                nome: 'DTP (Tríplice Bacteriana)',
                doseRecomendada: `${dtp.length + 1}º reforço`,
                status: idadeMeses > mesAlvo ? 'atrasada' : idadeMeses === mesAlvo ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: mesAlvo === 15 ? '15 meses' : '4 anos',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Reforço contra difteria, tétano e coqueluche.',
                prioridade: idadeMeses >= mesAlvo ? 3 : 10 + mesAlvo,
            });
        }
    }

    // 12. VARICELA (15 meses e 4 anos — até 6a 11m)
    if (!isGestante && idadeAnos < 7) {
        const vz = obterDoses(historico, ['VZ']);
        const marcosVz = [15, 48];
        if (vz.length < 2) {
            const mesAlvo = marcosVz[vz.length];
            const dataAlvo = adicionarMeses(nascimento, mesAlvo);
            adicionar({
                codigo: 'VZ',
                nome: 'Varicela (Catapora)',
                doseRecomendada: `${vz.length + 1}ª dose`,
                status: idadeMeses > mesAlvo ? 'atrasada' : idadeMeses === mesAlvo ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: mesAlvo === 15 ? '15 meses' : '4 anos',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Prevenção da varicela (catapora).',
                prioridade: idadeMeses >= mesAlvo ? 3 : 10 + mesAlvo,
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
                status: idadeMeses > 15 ? 'atrasada' : idadeMeses === 15 ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: '15 meses',
                dataPrevista: formatarDataBR(dataAlvo),
                motivo: 'Prevenção contra Hepatite A.',
                prioridade: idadeMeses >= 15 ? 3 : 25,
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
            const jaPassou = hoje.getTime() >= dataSegunda.getTime();
            adicionar({
                codigo: 'DNG4',
                nome: 'Dengue (DNG4)',
                doseRecomendada: '2ª dose',
                status: jaPassou ? 'pendente' : 'proxima',
                idadeRecomendadaTexto: '3 meses após a 1ª dose',
                dataPrevista: formatarDataBR(dataSegunda),
                motivo: 'Conclusão do esquema contra dengue.',
                prioridade: jaPassou ? 2 : 30,
            });
        }
    }

    // 16. dT - DUPLA ADULTO (a partir de 7 anos: 3 doses se incompleto, reforço a cada 10 anos)
    if (idadeAnos >= 7) {
        const dtTodas = obterDoses(historico, ['DT', 'DTP', 'PENTA', 'DTPA']);
        if (dtTodas.length < 3) {
            adicionar({
                codigo: 'DT',
                nome: 'Dupla Adulto (dT)',
                doseRecomendada: `${dtTodas.length + 1}ª dose`,
                status: 'atrasada',
                idadeRecomendadaTexto: 'Esquema básico (3 doses)',
                motivo: 'Proteção contra difteria e tétano.',
                prioridade: 3,
            });
        } else {
            const ultima = dtTodas[dtTodas.length - 1]?.dataObj;
            if (ultima) {
                const proximoReforco = adicionarAnos(ultima, 10);
                const vencido = hoje.getTime() >= proximoReforco.getTime();
                adicionar({
                    codigo: 'DT',
                    nome: 'Dupla Adulto (dT)',
                    doseRecomendada: 'Reforço (a cada 10 anos)',
                    status: vencido ? 'atrasada' : 'proxima',
                    idadeRecomendadaTexto: 'A cada 10 anos',
                    dataPrevista: formatarDataBR(proximoReforco),
                    motivo: 'Reforço periódico contra difteria e tétano.',
                    prioridade: vencido ? 3 : 80,
                });
            }
        }
    }

    // 17. INFLUENZA (anual para crianças 6m-5a, gestantes e idosos >= 60 anos)
    const elegivelInfluenza = (idadeMeses >= 6 && idadeAnos < 6) || isGestante || idadeAnos >= 60;
    if (elegivelInfluenza) {
        const inf = obterDoses(historico, ['INFLUENZA']);
        const tomouEsteAno = inf.some(d => d.dataObj && d.dataObj.getFullYear() === hoje.getFullYear());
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

    // 18. COVID-19 (crianças 6m-4a: 3 doses; gestantes: 1 dose; idosos >=60: a cada 6 meses)
    const covid = obterDoses(historico, ['COVID']);
    if (idadeMeses >= 6 && idadeAnos < 5 && covid.length < 3) {
        const marcosCovid = [6, 7, 9];
        const mesAlvo = marcosCovid[covid.length];
        const dataAlvo = adicionarMeses(nascimento, mesAlvo);
        adicionar({
            codigo: 'COVID',
            nome: 'Covid-19',
            doseRecomendada: `${covid.length + 1}ª dose`,
            status: idadeMeses > mesAlvo ? 'atrasada' : idadeMeses === mesAlvo ? 'pendente' : 'proxima',
            idadeRecomendadaTexto: `${mesAlvo} meses`,
            dataPrevista: formatarDataBR(dataAlvo),
            motivo: 'Prevenção das formas graves de Covid-19.',
            prioridade: idadeMeses >= mesAlvo ? 3 : 10 + mesAlvo,
        });
    } else if (idadeAnos >= 60) {
        const ultimaCovid = covid[covid.length - 1]?.dataObj;
        const proximaCovid = ultimaCovid ? adicionarMeses(ultimaCovid, 6) : hoje;
        const vencida = !ultimaCovid || hoje.getTime() >= proximaCovid.getTime();
        adicionar({
            codigo: 'COVID',
            nome: 'Covid-19',
            doseRecomendada: 'Dose periódica (a cada 6 meses)',
            status: vencida ? 'pendente' : 'proxima',
            idadeRecomendadaTexto: 'A cada 6 meses (60+ anos)',
            dataPrevista: formatarDataBR(proximaCovid),
            motivo: 'Reforço semestral contra formas graves de Covid-19.',
            prioridade: vencida ? 2 : 50,
        });
    } else if (isGestante) {
        const ultimaCovid = covid[covid.length - 1]?.dataObj;
        const maisDe6Meses = !ultimaCovid || (hoje.getTime() - ultimaCovid.getTime()) >= 180 * 86400000;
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

    pendentes.sort((a, b) => a.prioridade - b.prioridade);
    futuras.sort((a, b) => a.prioridade - b.prioridade);

    const proximaVacina = pendentes[0] || futuras[0] || null;

    return {
        proximaVacina,
        pendentes,
        futuras,
    };
}
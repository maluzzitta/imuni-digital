import { createContext, useContext, useState, ReactNode } from 'react';

export type PerfilAtivo = {
    tipo: 'usuario' | 'dependente';
    id: string; // UID do usuário ou ID do documento do dependente
    nome: string;
    dataNascimento?: Date;
    sexo?: string;
    cor?: string;
};

type ContextType = {
    perfilAtivo: PerfilAtivo | null;
    selecionarPerfil: (perfil: PerfilAtivo) => void;
    voltarParaUsuario: () => void;
};

const PerfilAtivoContext = createContext<ContextType>({} as ContextType);

export function PerfilAtivoProvider({ children }: { children: ReactNode }) {
    const [perfilAtivo, setPerfilAtivo] = useState<PerfilAtivo | null>(null);

    function selecionarPerfil(perfil: PerfilAtivo) {
        setPerfilAtivo(perfil);
    }

    function voltarParaUsuario() {
        setPerfilAtivo(null); // null significa: usar o usuário logado no Firebase Auth
    }

    return (
        <PerfilAtivoContext.Provider value={{ perfilAtivo, selecionarPerfil, voltarParaUsuario }}>
            {children}
        </PerfilAtivoContext.Provider>
    );
}

export function usePerfilAtivo() {
    return useContext(PerfilAtivoContext);
}
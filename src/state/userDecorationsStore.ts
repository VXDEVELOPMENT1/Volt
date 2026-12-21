import { createVoltStore } from './createVoltStore';

export interface IUserDecoration {
    nameClass: string;
    textClass: string;
    nameIcon: string;
    cover: string;
}

interface UserDecorationsState {
    decorations: Readonly<Record<number, IUserDecoration>>;
    setDecoration: (userId: number, decoration: IUserDecoration | null) => void;
    clearDecorations: () => void;
}

export const useUserDecorationsStore = createVoltStore<UserDecorationsState>()((set) => ({
    decorations: {},
    setDecoration: (userId, decoration) =>
        set((state) => {
            const decorations = { ...state.decorations };

            if (decoration) decorations[userId] = decoration;
            else delete decorations[userId];

            return { decorations };
        }),
    clearDecorations: () => set({ decorations: {} })
}));

export const GetUserDecoration = (userId: number): IUserDecoration | null => useUserDecorationsStore.getState().decorations[userId] ?? null;

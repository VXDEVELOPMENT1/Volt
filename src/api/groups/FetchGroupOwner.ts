import { GetOptionalConfigurationValue } from '../volt';

export interface GroupOwnerCard {
    id: number;
    username: string;
    figure: string;
}

export const FetchGroupOwner = async (groupId: number, signal: AbortSignal): Promise<GroupOwnerCard | null> => {
    const apiUrl = GetOptionalConfigurationValue<string>('profile.api.url', '/api/profil').replace(/\/+$/, '');

    try {
        const response = await fetch(`${apiUrl}/grup/${groupId}`, { credentials: 'same-origin', headers: { Accept: 'application/json' }, signal });

        if (!response.ok) return null;

        return (await response.json()) as GroupOwnerCard;
    } catch {
        return null;
    }
};

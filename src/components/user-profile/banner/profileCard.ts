import { GetOptionalConfigurationValue } from '../../../api';

export type ProfileMediaType = 'banner' | 'resim';

export interface ProfileCardFriend {
    id: number;
    username: string;
    figure: string;
    motto: string;
    online: boolean;
}

export interface ProfileCardRoom {
    id: number;
    name: string;
    users: number;
    score: number;
    image: string | null;
}

export interface ProfileCardGroupOwner {
    groupId: number;
    id: number;
    username: string;
    figure: string;
}

export interface ProfileCard {
    respects: number;
    rankBadge: string;
    customizable: boolean;
    own: boolean;
    form: string | null;
    banner: string | null;
    picture: string | null;
    friends: ProfileCardFriend[];
    rooms: ProfileCardRoom[];
    groupOwners?: ProfileCardGroupOwner[];
}

export interface ProfileMediaResult {
    ok: boolean;
    url: string | null;
    message: string | null;
}

export const PROFILE_MEDIA_ACCEPT = '.gif,.png,.jpg,.jpeg,.webp';

const PROFILE_MEDIA_TYPES = ['image/gif', 'image/png', 'image/jpeg', 'image/webp'];
const PROFILE_MEDIA_MAX_SIZE = 2 * 1024 * 1024;

const apiUrl = () => GetOptionalConfigurationValue<string>('profile.api.url', '/api/profil').replace(/\/+$/, '');

export const IsValidProfileMedia = (file: File) => !!file && PROFILE_MEDIA_TYPES.includes(file.type) && file.size > 0 && file.size <= PROFILE_MEDIA_MAX_SIZE;

export const FetchProfileCard = async (userId: number, signal: AbortSignal): Promise<ProfileCard | null> => {
    const response = await fetch(`${apiUrl()}/${userId}`, { credentials: 'same-origin', headers: { Accept: 'application/json' }, signal });

    if (!response.ok) return null;

    return (await response.json()) as ProfileCard;
};

const post = async (url: string, body: FormData): Promise<ProfileMediaResult> => {
    try {
        const response = await fetch(url, { method: 'POST', body, credentials: 'same-origin', headers: { Accept: 'application/json' } });
        const data = (await response.json().catch(() => null)) as { url?: string | null; hata?: string } | null;

        if (response.ok) return { ok: true, url: data?.url ?? null, message: null };

        return { ok: false, url: null, message: data?.hata ?? null };
    } catch {
        return { ok: false, url: null, message: null };
    }
};

export const UploadProfileMedia = (type: ProfileMediaType, file: File, form: string): Promise<ProfileMediaResult> => {
    const body = new FormData();

    body.append('__form', form);
    body.append('dosya', file);

    return post(`${apiUrl()}/medya/${type}`, body);
};

export const DeleteProfileMedia = (type: ProfileMediaType, form: string): Promise<ProfileMediaResult> => {
    const body = new FormData();

    body.append('__form', form);

    return post(`${apiUrl()}/medya/${type}/sil`, body);
};

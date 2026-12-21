import { GetSessionDataManager, RemoveFriendComposer, UserProfileParser } from '@volt/renderer';
import { ChangeEvent, FC, useEffect, useMemo, useRef, useState } from 'react';
import { FaTrashAlt, FaUpload } from 'react-icons/fa';
import { FriendlyTime, GetUserProfile, LocalizeText, localizeWithFallback, OpenMessengerChat, ReportType, SendMessageComposer } from '../../../api';
import { block as blockIcon } from '../../../assets/images/user-profile';
import { LayoutAvatarImageView, LayoutBadgeImageView, UserIdentityView } from '../../../common';
import { useFriendsActions, useFriendsState, useHelp, useNotification } from '../../../hooks';
import { DeleteProfileMedia, IsValidProfileMedia, PROFILE_MEDIA_ACCEPT, ProfileCard, ProfileMediaType, UploadProfileMedia } from './profileCard';

interface BannerProfileHeaderProps {
    userProfile: UserProfileParser;
    card: ProfileCard | null;
    isBlocked: boolean;
    onToggleBlock: () => void;
    onMediaChange: (type: ProfileMediaType, url: string | null) => void;
}

const MEDIA_TITLE = () => localizeWithFallback('profile.banner.media.title', 'Profil görselleri');

export const BannerProfileHeader: FC<BannerProfileHeaderProps> = ({ userProfile, card, isBlocked, onToggleBlock, onMediaChange }) => {
    const [requestSent, setRequestSent] = useState(userProfile.requestSent);
    const [isBusy, setIsBusy] = useState(false);
    const fileInput = useRef<HTMLInputElement>(null);
    const pendingType = useRef<ProfileMediaType>(null);
    const { showConfirm, simpleAlert } = useNotification();
    const { canRequestFriend } = useFriendsState();
    const { requestFriend } = useFriendsActions();
    const { report } = useHelp();
    const receivedAt = useMemo(() => (userProfile ? Date.now() : 0), [userProfile]);
    const isOwnProfile = userProfile.id === GetSessionDataManager().userId;
    const canEditMedia = isOwnProfile && !!card?.own && !!card.form;
    const canSendFriendRequest = !isOwnProfile && !userProfile.isMyFriend && !requestSent && !userProfile.requestSent && canRequestFriend(userProfile.id);
    const isRequestPending = !isOwnProfile && !userProfile.isMyFriend && (requestSent || userProfile.requestSent);
    const presence = userProfile.onlineStatus;
    const busyClass = isBusy ? ' is-busy' : '';

    useEffect(() => {
        setRequestSent(userProfile.requestSent);
    }, [userProfile]);

    const elapsed = () => {
        if (userProfile.secondsSinceLastVisit < 0) return '';

        return FriendlyTime.format(Math.max(0, userProfile.secondsSinceLastVisit + Math.floor((Date.now() - receivedAt) / 1000)), '.ago', 1);
    };

    const alertMedia = (message: string) => simpleAlert(message, null, null, null, MEDIA_TITLE());

    const editMedia = (type: ProfileMediaType) => {
        if (!card || isBusy) return;

        if (!card.customizable) {
            alertMedia(localizeWithFallback('profile.banner.media.vip', 'Profil görselleri VIP ve ekip üyelerine açık.'));

            return;
        }

        showConfirm(
            localizeWithFallback(
                'profile.banner.media.warning',
                'Uygunsuz görseller hesabının yasaklanmasına neden olabilir. PNG, GIF, JPG veya WEBP; en fazla 2 MB ve 4096 piksel.'
            ),
            () => {
                pendingType.current = type;
                fileInput.current?.click();
            },
            null,
            localizeWithFallback('profile.banner.media.choose', 'Görsel seç'),
            null,
            MEDIA_TITLE()
        );
    };

    const onMediaSelected = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.length ? event.target.files[0] : null;
        const type = pendingType.current;

        event.target.value = '';
        pendingType.current = null;

        if (!file || !type || !card?.form) return;

        if (!IsValidProfileMedia(file)) {
            alertMedia(localizeWithFallback('profile.banner.media.invalid', 'Yalnızca en fazla 2 MB boyutunda PNG, GIF, JPG veya WEBP görsel yüklenebilir.'));

            return;
        }

        setIsBusy(true);

        const result = await UploadProfileMedia(type, file, card.form);

        setIsBusy(false);

        if (result.ok && result.url) {
            onMediaChange(type, result.url);

            return;
        }

        alertMedia(result.message || localizeWithFallback('profile.banner.media.failed', 'Görsel yüklenemedi, biraz sonra tekrar dene.'));
    };

    const deleteMedia = (type: ProfileMediaType) => {
        if (!card?.form || isBusy) return;

        const form = card.form;

        showConfirm(
            type === 'banner'
                ? localizeWithFallback('profile.banner.media.delete.banner', 'Banner görselin kaldırılsın mı?')
                : localizeWithFallback('profile.banner.media.delete.picture', 'Profil resmin kaldırılsın mı?'),
            async () => {
                setIsBusy(true);

                const result = await DeleteProfileMedia(type, form);

                setIsBusy(false);

                if (result.ok) {
                    onMediaChange(type, null);

                    return;
                }

                alertMedia(result.message || localizeWithFallback('profile.banner.media.delete.failed', 'Görsel kaldırılamadı, biraz sonra tekrar dene.'));
            },
            null,
            localizeWithFallback('profile.banner.media.delete.confirm', 'Kaldır'),
            null,
            MEDIA_TITLE()
        );
    };

    const addFriend = () => {
        if (!canSendFriendRequest) return;

        requestFriend(userProfile.id, userProfile.username);
        setRequestSent(true);
    };

    const removeFriend = () =>
        showConfirm(
            LocalizeText('friendlist.removefriendconfirm.userlist', ['user_names'], [userProfile.username]),
            () => {
                SendMessageComposer(new RemoveFriendComposer(userProfile.id));
                GetUserProfile(userProfile.id);
            },
            null,
            null,
            null,
            localizeWithFallback('friendlist.removefriendconfirm.title', 'Arkadaşı sil')
        );

    const presenceText = presence === 1 ? localizeWithFallback('profile.banner.online', 'Çevrimiçi') : presence === 2 ? '' : elapsed();

    return (
        <div className="volt-banner-profile__header">
            <div className="volt-banner-profile__banner">
                {card?.banner && <img key={card.banner} className="volt-banner-profile__banner-image" src={card.banner} alt="" draggable={false} />}
                {!isOwnProfile && (
                    <button
                        type="button"
                        className={`volt-banner-profile__block${isBlocked ? ' is-active' : ''}`}
                        aria-pressed={isBlocked}
                        onClick={onToggleBlock}
                        title={
                            isBlocked
                                ? localizeWithFallback('extendedprofile.unblock_player.title', 'Engeli kaldır')
                                : localizeWithFallback('extendedprofile.block_player.title', 'Kullanıcıyı engelle')
                        }
                    >
                        <img src={blockIcon} alt="" draggable={false} />
                    </button>
                )}
                <div className="volt-banner-profile__actions">
                    {!isOwnProfile && userProfile.isMyFriend && (
                        <>
                            <button type="button" className="volt-banner-profile__action is-message" onClick={() => OpenMessengerChat(userProfile.id)}>
                                {localizeWithFallback('profile.banner.message', 'Mesaj gönder')}
                            </button>
                            <button type="button" className="volt-banner-profile__action is-remove" onClick={removeFriend}>
                                {localizeWithFallback('profile.banner.remove', 'Arkadaşlıktan çıkar')}
                            </button>
                        </>
                    )}
                    {canSendFriendRequest && (
                        <button type="button" className="volt-banner-profile__action is-add" onClick={addFriend}>
                            {LocalizeText('extendedprofile.addasafriend')}
                        </button>
                    )}
                    {isRequestPending && <span className="volt-banner-profile__action is-pending">{LocalizeText('extendedprofile.friendrequestsent')}</span>}
                    {!isOwnProfile && (
                        <button
                            type="button"
                            className="volt-banner-profile__action is-report"
                            onClick={() => report(ReportType.BULLY, { reportedUserId: userProfile.id })}
                        >
                            {localizeWithFallback('infostand.button.report', 'Şikayet et')}
                        </button>
                    )}
                </div>
            </div>
            <div className="volt-banner-profile__avatar">
                {card?.picture ? (
                    <img key={card.picture} className="volt-banner-profile__picture" src={card.picture} alt="" draggable={false} />
                ) : (
                    <LayoutAvatarImageView figure={userProfile.figure} direction={2} />
                )}
            </div>
            {canEditMedia && (
                <div className={`volt-banner-profile__avatar-tools${busyClass}`}>
                    <button
                        type="button"
                        title={localizeWithFallback('profile.banner.media.picture', 'Profil resmini değiştir')}
                        onClick={() => editMedia('resim')}
                    >
                        <FaUpload />
                    </button>
                    {card.picture && (
                        <button
                            type="button"
                            title={localizeWithFallback('profile.banner.media.delete.picture.title', 'Profil resmini kaldır')}
                            onClick={() => deleteMedia('resim')}
                        >
                            <FaTrashAlt />
                        </button>
                    )}
                </div>
            )}
            {canEditMedia && (
                <input ref={fileInput} type="file" accept={PROFILE_MEDIA_ACCEPT} className="volt-banner-profile__file" onChange={onMediaSelected} />
            )}
            <div className="volt-banner-profile__identity">
                {!!card?.rankBadge && (
                    <div className="volt-banner-profile__rank">
                        <LayoutBadgeImageView badgeCode={card.rankBadge} />
                    </div>
                )}
                <UserIdentityView
                    className="volt-banner-profile__name"
                    nameClassName="username volt-banner-profile__name-text"
                    username={userProfile.username}
                />
                <span className={`volt-banner-profile__status ${presence === 1 ? 'is-online' : presence === 2 ? 'is-hidden' : 'is-offline'}`} />
                {!!presenceText && (
                    <span className="volt-banner-profile__presence" title={presence === 1 ? elapsed() : undefined}>
                        {presenceText}
                    </span>
                )}
                <span className="volt-banner-profile__divider" />
                <span className="volt-banner-profile__motto">{userProfile.motto}</span>
                {canEditMedia && (
                    <div className={`volt-banner-profile__banner-tools${busyClass}`}>
                        <button
                            type="button"
                            title={localizeWithFallback('profile.banner.media.banner', 'Banner görselini değiştir')}
                            onClick={() => editMedia('banner')}
                        >
                            <FaUpload />
                        </button>
                        {card.banner && (
                            <button
                                type="button"
                                title={localizeWithFallback('profile.banner.media.delete.banner.title', 'Banner görselini kaldır')}
                                onClick={() => deleteMedia('banner')}
                            >
                                <FaTrashAlt />
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

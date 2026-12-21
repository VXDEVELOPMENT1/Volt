import { GetSessionDataManager } from '@volt/renderer';
import { FC, MouseEvent, useEffect, useState } from 'react';
import { CreateLinkEvent, GetUserProfile, IsTouchLayout, LocalizeText, localizeWithFallback, SanitizeHtml, useVoltLayout } from '../../../api';
import { frankStop } from '../../../assets/images/user-profile';
import { VoltCardHeaderView, VoltCardView } from '../../../common';
import { useIsUserBlocked, useNotification } from '../../../hooks';
import { useUserProfileStore } from '../../../state';
import { GroupsContainerView } from '../GroupsContainerView';
import { BannerProfileBadges } from './BannerProfileBadges';
import { BannerProfileHeader } from './BannerProfileHeader';
import { BannerProfileInfo } from './BannerProfileInfo';
import { BannerProfileFriends, BannerProfileRooms } from './BannerProfileLists';
import { FetchProfileCard, ProfileCard, ProfileMediaType } from './profileCard';
import '../../../css/user-profile/BannerProfileView.css';

type BannerProfileTab = 'groups' | 'friends' | 'rooms';

interface CardState {
    userId: number;
    card: ProfileCard | null;
    loaded: boolean;
}

const WINDOW_WIDTH = 680;
const WINDOW_HEIGHT = 790;

const trimLabel = (text: string) => text.replace(/:\s*$/, '').trim();

export const BannerProfileView: FC<{}> = () => {
    const isTouch = IsTouchLayout(useVoltLayout());
    const userProfile = useUserProfileStore((state) => state.userProfile);
    const userBadges = useUserProfileStore((state) => state.userBadges);
    const userRelationships = useUserProfileStore((state) => state.userRelationships);
    const [windowPosition, setWindowPosition] = useState<{ x: number; y: number } | null>(null);
    const [tab, setTab] = useState<BannerProfileTab>('groups');
    const [tabUserId, setTabUserId] = useState(-1);
    const [cardState, setCardState] = useState<CardState | null>(null);
    const isBlocked = useIsUserBlocked(userProfile?.id ?? -1);
    const { showConfirm } = useNotification();

    useEffect(() => {
        if (!userProfile) return;

        const controller = new AbortController();
        const userId = userProfile.id;

        setCardState((previous) => (previous?.userId === userId ? previous : { userId, card: null, loaded: false }));

        FetchProfileCard(userId, controller.signal)
            .then((card) => {
                if (!controller.signal.aborted) setCardState({ userId, card, loaded: true });
            })
            .catch(() => {
                if (!controller.signal.aborted) setCardState({ userId, card: null, loaded: true });
            });

        return () => controller.abort();
    }, [userProfile]);

    if (userProfile && !windowPosition) {
        setWindowPosition({ x: Math.max(0, (window.innerWidth - WINDOW_WIDTH) / 2), y: Math.max(0, (window.innerHeight - WINDOW_HEIGHT) / 2) });
    }

    if (userProfile && tabUserId !== userProfile.id) {
        setTabUserId(userProfile.id);
        setTab('groups');
    }

    if (!userProfile) return null;

    const isOwnProfile = userProfile.id === GetSessionDataManager().userId;
    const current = cardState?.userId === userProfile.id ? cardState : null;
    const card = current?.card ?? null;
    const isHidden = userProfile.hasNativeProfileFields && userProfile.isHidden && !isOwnProfile;

    const onClose = () => useUserProfileStore.getState().close();

    const toggleBlock = () => {
        const userId = userProfile.id;
        const key = isBlocked ? 'extendedprofile.unblock_player' : 'extendedprofile.block_player';
        const apply = () => (isBlocked ? GetSessionDataManager().unblockUser(userId) : GetSessionDataManager().blockUser(userId));

        showConfirm(
            localizeWithFallback(`${key}.desc`, isBlocked ? 'Bu kullanıcının engeli kaldırılsın mı?' : 'Bu kullanıcı engellensin mi?').replace(/\\n/g, '\n'),
            apply,
            null,
            null,
            null,
            localizeWithFallback(`${key}.title`, isBlocked ? 'Engeli kaldır' : 'Kullanıcıyı engelle')
        );
    };

    const onBlockedClick = (event: MouseEvent<HTMLDivElement>) => {
        if (!(event.target as HTMLElement).closest('a')) return;

        event.preventDefault();
        toggleBlock();
    };

    const onLeaveGroup = () => {
        if (isOwnProfile) GetUserProfile(userProfile.id);
    };

    const onMediaChange = (type: ProfileMediaType, url: string | null) =>
        setCardState((previous) => {
            if (!previous?.card || previous.userId !== userProfile.id) return previous;

            return { ...previous, card: type === 'banner' ? { ...previous.card, banner: url } : { ...previous.card, picture: url } };
        });

    const tabs: { id: BannerProfileTab; label: string }[] = [
        { id: 'groups', label: trimLabel(LocalizeText('avatar.profile.groups')) },
        { id: 'friends', label: `${trimLabel(LocalizeText('friendlist.friends'))} (${userProfile.friendsCount < 0 ? '-' : userProfile.friendsCount})` },
        { id: 'rooms', label: trimLabel(LocalizeText('extendedprofile.rooms')) }
    ];

    return (
        <VoltCardView
            className="volt-banner-profile-window"
            uniqueKey="volt-user-profile"
            frameStyle={3}
            isResizable={false}
            touchPresentation="full"
            initialPosition={windowPosition}
            onPositionChange={setWindowPosition}
            unconstrainedPosition
        >
            <VoltCardHeaderView headerText={LocalizeText('extendedprofile.caption')} onCloseClick={onClose} />
            <div className={`volt-banner-profile${isBlocked ? ' is-blocked' : ''}`}>
                {isBlocked && (
                    <div className="volt-banner-profile__blocked">
                        <div
                            className="volt-banner-profile__blocked-text"
                            onClick={onBlockedClick}
                            dangerouslySetInnerHTML={{
                                __html: SanitizeHtml(
                                    localizeWithFallback(
                                        'extendedprofile.blocked',
                                        'Bu kullanıcıyı engelledin. <a href="event:profile/unblock">Engeli kaldır</a>'
                                    )
                                        .split(' href="event:profile/unblock"')
                                        .join('')
                                )
                            }}
                        />
                        <img className="volt-banner-profile__blocked-frank" src={frankStop} alt="" draggable={false} />
                    </div>
                )}
                <BannerProfileHeader userProfile={userProfile} card={card} isBlocked={isBlocked} onToggleBlock={toggleBlock} onMediaChange={onMediaChange} />
                <BannerProfileInfo
                    userProfile={userProfile}
                    userBadges={userBadges}
                    relationships={userRelationships}
                    respects={card ? card.respects : null}
                    onClose={onClose}
                />
                <BannerProfileBadges isTouch={isTouch} userBadges={userBadges} />
                {isHidden ? (
                    <div className="volt-banner-profile__hidden">
                        {localizeWithFallback('profile.full_profile_hidden', 'Bu kullanıcının tam profili gizli.')}
                    </div>
                ) : (
                    <>
                        <div className="volt-banner-profile__tabs" role="tablist">
                            {tabs.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === item.id}
                                    className={`volt-banner-profile__tab${tab === item.id ? ' is-active' : ''}`}
                                    onClick={() => setTab(item.id)}
                                >
                                    {item.label}
                                </button>
                            ))}
                            {isOwnProfile && (
                                <div className="volt-banner-profile__own-links">
                                    <button type="button" className="volt-banner-profile__link" onClick={() => CreateLinkEvent('avatar-editor/show')}>
                                        {LocalizeText('extended.profile.change.looks')}
                                    </button>
                                    <button type="button" className="volt-banner-profile__link" onClick={() => CreateLinkEvent('inventory/show/badges')}>
                                        {LocalizeText('extended.profile.change.badges')}
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="volt-banner-profile__tab-content" role="tabpanel">
                            {tab === 'groups' && (
                                <GroupsContainerView isTouch={isTouch} groups={userProfile.groups} itsMe={isOwnProfile} onLeaveGroup={onLeaveGroup} />
                            )}
                            {tab === 'friends' && <BannerProfileFriends card={card} loaded={!!current?.loaded} />}
                            {tab === 'rooms' && <BannerProfileRooms card={card} loaded={!!current?.loaded} username={userProfile.username} />}
                        </div>
                    </>
                )}
            </div>
        </VoltCardView>
    );
};

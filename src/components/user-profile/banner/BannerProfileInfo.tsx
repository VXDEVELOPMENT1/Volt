import {
    FindNewFriendsMessageComposer,
    GetSessionDataManager,
    IUserCurrentBadgeData,
    RelationshipStatusEnum,
    RelationshipStatusInfoMessageParser,
    UserProfileParser
} from '@volt/renderer';
import { FC } from 'react';
import { CreateLinkEvent, GetUserProfile, LocalizeText, localizeWithFallback, SendMessageComposer } from '../../../api';
import { badgeEmblemDefault } from '../../../assets/images/leaderboard_badge';
import achievementIcon from '../../../assets/images/user-profile/banner/achievement.png';
import createdIcon from '../../../assets/images/user-profile/banner/created.png';
import heartIcon from '../../../assets/images/user-profile/banner/heart.png';
import respectIcon from '../../../assets/images/user-profile/banner/respect.png';
import skullIcon from '../../../assets/images/user-profile/banner/skull.png';
import smileIcon from '../../../assets/images/user-profile/banner/smile.png';
import { LayoutAvatarImageView } from '../../../common';
import { useNotification } from '../../../hooks';

interface BannerProfileInfoProps {
    userProfile: UserProfileParser;
    userBadges: IUserCurrentBadgeData[];
    relationships: RelationshipStatusInfoMessageParser | null;
    respects: number | null;
    onClose: () => void;
}

const RELATIONSHIPS: { type: number; icon: string }[] = [
    { type: RelationshipStatusEnum.HEART, icon: heartIcon },
    { type: RelationshipStatusEnum.SMILE, icon: smileIcon },
    { type: RelationshipStatusEnum.BOBBA, icon: skullIcon }
];

const plain = (text: string) =>
    text
        .replace(/<[^>]*>/g, '')
        .replace(/%\w+%/g, '')
        .replace(/:\s*$/, '')
        .trim();

export const BannerProfileInfo: FC<BannerProfileInfoProps> = ({ userProfile, userBadges, relationships, respects, onClose }) => {
    const { showConfirm } = useNotification();
    const isOwnProfile = userProfile.id === GetSessionDataManager().userId;
    const native = userProfile.hasNativeProfileFields;
    const badgeTotal = native ? userProfile.totalBadges : userBadges.length;

    const findFriends = () =>
        showConfirm(
            localizeWithFallback(
                'extendedprofile.add.friends.alert.body',
                'Bu bağlantı seni bulunduğun odadan çıkarıp yeni arkadaşlar bulabileceğin bir odaya götürür.'
            ),
            () => {
                SendMessageComposer(new FindNewFriendsMessageComposer());
                onClose();
            },
            null,
            null,
            null,
            localizeWithFallback('extendedprofile.add.friends.alert.title', 'Odadan çıkılsın mı?')
        );

    const relationshipRow = (type: number, icon: string) => {
        const info = relationships?.relationshipStatusMap.hasKey(type) ? relationships.relationshipStatusMap.getValue(type) : null;
        const name = RelationshipStatusEnum.RELATIONSHIP_NAMES[type].toLocaleLowerCase();
        const hasFriends = !!info && info.friendCount > 0 && info.randomFriendId >= 1;

        return (
            <div key={type} className="volt-banner-profile__row">
                <img className="volt-banner-profile__icon" src={icon} alt="" draggable={false} />
                {hasFriends ? (
                    <span className="volt-banner-profile__row-text">
                        <button type="button" className="volt-banner-profile__link is-bold" onClick={() => GetUserProfile(info.randomFriendId)}>
                            {info.randomFriendName}
                        </button>
                        {info.friendCount > 1 && ` ${LocalizeText(`extendedprofile.relstatus.others.${name}`, ['count'], [(info.friendCount - 1).toString()])}`}
                    </span>
                ) : (
                    <span className="volt-banner-profile__row-text">
                        {LocalizeText('extendedprofile.no.friends.in.this.category')}
                        {isOwnProfile && (
                            <>
                                {' '}
                                <button type="button" className="volt-banner-profile__link" onClick={findFriends}>
                                    {LocalizeText('extendedprofile.add.friends')}
                                </button>
                            </>
                        )}
                    </span>
                )}
            </div>
        );
    };

    return (
        <div className="volt-banner-profile__info">
            <div className="volt-banner-profile__info-column">
                <div className="volt-banner-profile__row is-bold">
                    <img className="volt-banner-profile__icon" src={achievementIcon} alt="" draggable={false} />
                    <span className="volt-banner-profile__row-text">
                        {native
                            ? `${LocalizeText('generic.level')} ${userProfile.level} · ${userProfile.achievementPoints} ${plain(LocalizeText('extendedprofile.achievementscore'))}`
                            : `${userProfile.achievementPoints} ${plain(LocalizeText('extendedprofile.achievementscore'))}`}
                    </span>
                </div>
                {respects !== null && (
                    <div className="volt-banner-profile__row is-bold">
                        <img className="volt-banner-profile__icon" src={respectIcon} alt="" draggable={false} />
                        <span className="volt-banner-profile__row-text">
                            {respects} {localizeWithFallback('profile.banner.respects', 'Saygı')}
                        </span>
                    </div>
                )}
                <div className="volt-banner-profile__row is-bold">
                    <img className="volt-banner-profile__icon" src={createdIcon} alt="" draggable={false} />
                    <span className="volt-banner-profile__row-text">
                        {plain(LocalizeText('extendedprofile.created'))}: {userProfile.registration}
                    </span>
                </div>
                <div className="volt-banner-profile__row is-bold">
                    <img className="volt-banner-profile__icon is-badge" src={badgeEmblemDefault} alt="" draggable={false} />
                    <button type="button" className="volt-banner-profile__link is-bold" onClick={() => CreateLinkEvent('badge_leaderboard/0/-1/0')}>
                        {plain(LocalizeText('inventory.badges'))}: {badgeTotal}
                        {native && userProfile.badgeRank >= 0 && ` (#${userProfile.badgeRank})`}
                    </button>
                </div>
            </div>
            <div className="volt-banner-profile__info-column">{RELATIONSHIPS.map((relationship) => relationshipRow(relationship.type, relationship.icon))}</div>
            <div className="volt-banner-profile__figure">
                <LayoutAvatarImageView figure={userProfile.figure} direction={4} />
            </div>
        </div>
    );
};

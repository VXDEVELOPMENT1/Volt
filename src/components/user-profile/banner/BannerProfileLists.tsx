import { FC } from 'react';
import { CreateLinkEvent, GetUserProfile, localizeWithFallback } from '../../../api';
import respectIcon from '../../../assets/images/user-profile/banner/respect.png';
import { LayoutAvatarImageView } from '../../../common';
import { ProfileCard } from './profileCard';

interface BannerProfileListProps {
    card: ProfileCard | null;
    loaded: boolean;
}

const ListState: FC<{ text: string }> = ({ text }) => <div className="volt-banner-profile__empty">{text}</div>;

const loadingOrFailed = (loaded: boolean) =>
    loaded
        ? localizeWithFallback('profile.banner.unavailable', 'Profil bilgileri şu an yüklenemedi.')
        : localizeWithFallback('profile.banner.loading', 'Yükleniyor...');

export const BannerProfileFriends: FC<BannerProfileListProps> = ({ card, loaded }) => {
    if (!card) return <ListState text={loadingOrFailed(loaded)} />;

    if (!card.friends.length) return <ListState text={localizeWithFallback('profile.banner.friends.empty', 'Henüz arkadaşı yok.')} />;

    return (
        <div className="volt-banner-profile__friends">
            {card.friends.map((friend) => (
                <button key={friend.id} type="button" className="volt-banner-profile__friend" onClick={() => GetUserProfile(friend.id)}>
                    <span className="volt-banner-profile__friend-avatar">
                        <LayoutAvatarImageView figure={friend.figure} direction={2} />
                    </span>
                    <span className="volt-banner-profile__friend-text">
                        <span className="volt-banner-profile__friend-name">
                            <span className={`volt-banner-profile__status ${friend.online ? 'is-online' : 'is-offline'}`} />
                            <span className="volt-banner-profile__friend-username">{friend.username}</span>
                        </span>
                        <span className="volt-banner-profile__friend-motto">{friend.motto}</span>
                    </span>
                </button>
            ))}
        </div>
    );
};

interface BannerProfileRoomsProps extends BannerProfileListProps {
    username: string;
}

export const BannerProfileRooms: FC<BannerProfileRoomsProps> = ({ card, loaded, username }) => {
    const searchAll = () => CreateLinkEvent(`navigator/search/hotel_view/owner:${username}`);

    if (!card) return <ListState text={loadingOrFailed(loaded)} />;

    return (
        <div className="volt-banner-profile__rooms-tab">
            {card.rooms.length ? (
                <div className="volt-banner-profile__rooms">
                    {card.rooms.map((room) => (
                        <button key={room.id} type="button" className="volt-banner-profile__room" onClick={() => CreateLinkEvent(`navigator/goto/${room.id}`)}>
                            <span className="volt-banner-profile__room-thumbnail">{room.image && <img src={room.image} alt="" draggable={false} />}</span>
                            <span className="volt-banner-profile__room-details">
                                <span className="volt-banner-profile__room-name">{room.name}</span>
                                <span className="volt-banner-profile__room-meta">
                                    <img className="volt-banner-profile__icon" src={respectIcon} alt="" draggable={false} />
                                    <span>{room.score}</span>
                                    <span className="volt-banner-profile__room-users">
                                        {localizeWithFallback('profile.banner.room.users', '%count% kişi', ['count'], [room.users.toString()]).replace(
                                            '%count%',
                                            room.users.toString()
                                        )}
                                    </span>
                                </span>
                            </span>
                        </button>
                    ))}
                </div>
            ) : (
                <ListState text={localizeWithFallback('profile.banner.rooms.empty', 'Henüz odası yok.')} />
            )}
            <button type="button" className="volt-banner-profile__search" onClick={searchAll}>
                {localizeWithFallback('profile.banner.rooms.search', 'Tüm odalarını gezginde göster')}
            </button>
        </div>
    );
};

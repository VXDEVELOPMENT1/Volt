import { GroupInformationComposer, GroupInformationEvent, GroupInformationParser, HabboGroupEntryData } from '@volt/renderer';
import { FC, useCallback, useEffect, useState } from 'react';
import {
    CreateLinkEvent,
    GetGroupManager,
    GetGroupMembers,
    GetUserProfile,
    GroupMembershipType,
    GroupType,
    LocalizeText,
    localizeWithFallback,
    SendMessageComposer,
    ToggleFavoriteGroup,
    TryJoinGroup,
    TryVisitRoom
} from '../../../api';
import createdIcon from '../../../assets/images/user-profile/banner/group-created.png';
import deleteIcon from '../../../assets/images/user-profile/banner/group-delete.png';
import favouriteIcon from '../../../assets/images/user-profile/banner/group-favourite.png';
import manageIcon from '../../../assets/images/user-profile/banner/group-manage.png';
import membersIcon from '../../../assets/images/user-profile/banner/group-members.png';
import roomIcon from '../../../assets/images/user-profile/banner/group-room.png';
import { LayoutAvatarImageView, LayoutBadgeImageView } from '../../../common';
import { useGroupLeaveAndDelete, useMessageEvent } from '../../../hooks';
import { ProfileCardGroupOwner } from './profileCard';

interface BannerProfileGroupsProps {
    groups: HabboGroupEntryData[];
    owners: ProfileCardGroupOwner[];
    itsMe: boolean;
    onLeaveGroup: () => void;
}

interface BannerProfileGroupDetailsProps {
    group: GroupInformationParser;
    entry: HabboGroupEntryData;
    owner: ProfileCardGroupOwner | null;
    itsMe: boolean;
    onLeaveGroup: () => void;
}

const BannerProfileGroupDetails: FC<BannerProfileGroupDetailsProps> = ({ group, entry, owner, itsMe, onLeaveGroup }) => {
    const [joinSent, setJoinSent] = useState(false);
    const { canDelete, leave, deleteGroup } = useGroupLeaveAndDelete(group, onLeaveGroup);

    useEffect(() => setJoinSent(false), [group]);

    const status = group.membershipType;
    const canJoin = status === GroupMembershipType.NOT_MEMBER && (group.type === GroupType.REGULAR || group.type === 4);
    const canRequest = status === GroupMembershipType.NOT_MEMBER && group.type === GroupType.EXCLUSIVE;
    const canLeave = group.isGuild && !group.isOwner && status === GroupMembershipType.MEMBER;
    const canManage = group.isOwner && group.isGuild;
    const ownerName = owner?.username ?? group.ownerName;
    const description = [group.description, `(${localizeWithFallback('profile.banner.group.id', 'Grup kimliği: %id%', ['id'], [group.id.toString()]).replace('%id%', group.id.toString())})`]
        .filter((part) => part.trim().length)
        .join(' ');

    const joinGroup = () => {
        setJoinSent(true);
        TryJoinGroup(group.id);
    };

    return (
        <>
            <div className="volt-banner-profile__group-side">
                <div className="volt-banner-profile__group-badge">
                    <LayoutBadgeImageView badgeCode={group.badge} isGroup scale={2} />
                </div>
                <button
                    type="button"
                    className="volt-banner-profile__group-owner"
                    disabled={!owner}
                    onClick={() => owner && GetUserProfile(owner.id)}
                >
                    <span className="volt-banner-profile__group-owner-avatar">
                        {owner?.figure && <LayoutAvatarImageView figure={owner.figure} direction={2} />}
                    </span>
                    <span className="volt-banner-profile__group-owner-name">{ownerName}</span>
                </button>
                {itsMe && (
                    <button type="button" className="volt-banner-profile__group-button is-favourite" onClick={() => ToggleFavoriteGroup(entry)}>
                        <img src={favouriteIcon} alt="" draggable={false} />
                        <span>{LocalizeText(entry.favourite ? 'group.clearfavourite' : 'group.makefavourite')}</span>
                    </button>
                )}
                {canManage && (
                    <button type="button" className="volt-banner-profile__group-manage" onClick={() => GetGroupManager(group.id)}>
                        <img src={manageIcon} alt="" draggable={false} />
                        <span>{LocalizeText('group.manage')}</span>
                    </button>
                )}
            </div>
            <div className="volt-banner-profile__group-main">
                <div className="volt-banner-profile__group-name">{group.title}</div>
                <div className="volt-banner-profile__group-facts">
                    <div className="volt-banner-profile__group-fact is-created">
                        <img src={createdIcon} alt="" draggable={false} />
                        <span>
                            {localizeWithFallback('profile.banner.group.created', 'Oluşturulma tarihi:')}
                            <br />
                            {group.createdAt}
                        </span>
                    </div>
                    <div className="volt-banner-profile__group-fact">
                        <img src={membersIcon} alt="" draggable={false} />
                        <span className="volt-banner-profile__group-fact-links">
                            <button type="button" className="volt-banner-profile__link is-bold" onClick={() => GetGroupMembers(group.id, 0)}>
                                {LocalizeText('group.membercount', ['totalMembers'], [group.membersCount.toString()])}
                            </button>
                            {group.pendingRequestsCount > 0 && (
                                <button type="button" className="volt-banner-profile__link" onClick={() => GetGroupMembers(group.id, 2)}>
                                    {LocalizeText('group.pendingmembercount', ['amount'], [group.pendingRequestsCount.toString()])}
                                </button>
                            )}
                        </span>
                    </div>
                </div>
                <div className="volt-banner-profile__group-description">{description}</div>
                {status === GroupMembershipType.REQUEST_PENDING && (
                    <div className="volt-banner-profile__group-note">{LocalizeText('group.membershippending')}</div>
                )}
                {group.roomId > -1 && (
                    <button type="button" className="volt-banner-profile__group-button is-room" onClick={() => TryVisitRoom(group.roomId)}>
                        <img src={roomIcon} alt="" draggable={false} />
                        <span>{LocalizeText('group.linktobase', ['room_name'], [group.roomName])}</span>
                    </button>
                )}
                {group.hasForum && (
                    <button type="button" className="volt-banner-profile__group-button is-forum" onClick={() => CreateLinkEvent('groupforum/' + group.id)}>
                        <span>{LocalizeText('group.showforum')}</span>
                    </button>
                )}
                {(canJoin || canRequest) && (
                    <button type="button" className="volt-banner-profile__group-button is-join" disabled={joinSent} onClick={joinGroup}>
                        <span>{LocalizeText(canRequest ? 'group.requestmembership' : 'group.join')}</span>
                    </button>
                )}
                {canLeave && (
                    <button type="button" className="volt-banner-profile__group-button is-delete" onClick={leave}>
                        <span>{LocalizeText('group.leave')}</span>
                    </button>
                )}
                {canDelete && (
                    <button type="button" className="volt-banner-profile__group-button is-delete" onClick={deleteGroup}>
                        <img src={deleteIcon} alt="" draggable={false} />
                        <span>{LocalizeText('group.delete')}</span>
                    </button>
                )}
            </div>
        </>
    );
};

export const BannerProfileGroups: FC<BannerProfileGroupsProps> = ({ groups, owners, itsMe, onLeaveGroup }) => {
    const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
    const [groupInformation, setGroupInformation] = useState<GroupInformationParser | null>(null);
    const currentGroup = groups.find((group) => group.groupId === selectedGroupId) ?? groups[0];
    const currentGroupId = currentGroup?.groupId ?? null;

    const onGroupInformation = useCallback(
        (event: GroupInformationEvent) => {
            const parser = event.getParser();

            if (parser.id === currentGroupId && !parser.flag) setGroupInformation(parser);
        },
        [currentGroupId]
    );

    useMessageEvent<GroupInformationEvent>(GroupInformationEvent, onGroupInformation);

    useEffect(() => {
        setGroupInformation(null);

        if (currentGroupId) SendMessageComposer(new GroupInformationComposer(currentGroupId, false));
    }, [groups, currentGroupId]);

    const owner = owners.find((item) => item.groupId === currentGroupId) ?? null;

    return (
        <div className="volt-banner-profile__groups">
            <div className="volt-banner-profile__group-list">
                {groups.map((group) => (
                    <button
                        key={group.groupId}
                        type="button"
                        title={group.groupName}
                        aria-pressed={currentGroupId === group.groupId}
                        className={`volt-banner-profile__group-tile${currentGroupId === group.groupId ? ' is-selected' : ''}`}
                        onClick={() => setSelectedGroupId(group.groupId)}
                    >
                        <LayoutBadgeImageView badgeCode={group.badgeCode} isGroup />
                        {group.favourite && <img className="volt-banner-profile__group-star" src={favouriteIcon} alt="" draggable={false} />}
                    </button>
                ))}
            </div>
            <div className="volt-banner-profile__group-panel">
                {groupInformation?.id === currentGroupId && currentGroup ? (
                    <BannerProfileGroupDetails group={groupInformation} entry={currentGroup} owner={owner} itsMe={itsMe} onLeaveGroup={onLeaveGroup} />
                ) : (
                    <div className="volt-banner-profile__empty">{localizeWithFallback('profile.banner.loading', 'Yükleniyor...')}</div>
                )}
            </div>
        </div>
    );
};

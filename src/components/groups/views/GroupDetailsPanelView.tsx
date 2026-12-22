import {
    CreateLinkEvent,
    ExtendedProfileChangedMessageEvent,
    GetExtendedProfileByNameMessageComposer,
    GetSessionDataManager,
    GroupFavoriteComposer,
    GroupInformationComposer,
    GroupInformationParser,
    GroupUnfavoriteComposer,
    HabboGroupJoinFailedMessageEvent
} from '@volt/renderer';
import { FC, useEffect, useState } from 'react';
import {
    FetchGroupOwner,
    GetGroupManager,
    GetGroupMembers,
    GetUserProfile,
    GroupMembershipType,
    GroupOwnerCard,
    GroupType,
    LocalizeText,
    localizeWithFallback,
    SendMessageComposer,
    TryJoinGroup,
    TryVisitRoom
} from '../../../api';
import invitesIcon from '../../../assets/images/groups/group_groups_invites_icon.png';
import joinIcon from '../../../assets/images/groups/native/badge_part_add.png';
import createdIcon from '../../../assets/images/groups/panel/group-created.png';
import deleteIcon from '../../../assets/images/groups/panel/group-delete.png';
import favouriteIcon from '../../../assets/images/groups/panel/group-favourite.png';
import forumIcon from '../../../assets/images/groups/panel/group-forum.png';
import leaveIcon from '../../../assets/images/groups/panel/group-leave.png';
import manageIcon from '../../../assets/images/groups/panel/group-manage.png';
import membersIcon from '../../../assets/images/groups/panel/group-members.png';
import roomIcon from '../../../assets/images/groups/panel/group-room.png';
import { LayoutAvatarImageView, LayoutBadgeImageView } from '../../../common';
import { useGroupLeaveAndDelete, useMessageEvent } from '../../../hooks';
import { useGroupsWindowStore } from '../../../state';

interface GroupDetailsPanelViewProps {
    group: GroupInformationParser;
    onLeft: () => void;
}

export const GroupDetailsPanelView: FC<GroupDetailsPanelViewProps> = ({ group, onLeft }) => {
    const [owner, setOwner] = useState<GroupOwnerCard | null>(null);
    const [joinSent, setJoinSent] = useState(false);
    const { canDelete, leave, deleteGroup } = useGroupLeaveAndDelete(group, onLeft);

    useEffect(() => setJoinSent(false), [group]);

    useEffect(() => {
        const controller = new AbortController();

        setOwner(null);
        FetchGroupOwner(group.id, controller.signal).then((card) => {
            if (!controller.signal.aborted) setOwner(card);
        });

        return () => controller.abort();
    }, [group.id]);

    useMessageEvent<HabboGroupJoinFailedMessageEvent>(HabboGroupJoinFailedMessageEvent, () => setJoinSent(false));

    useMessageEvent<ExtendedProfileChangedMessageEvent>(ExtendedProfileChangedMessageEvent, (event) => {
        if (event.getParser().userId === GetSessionDataManager().userId) SendMessageComposer(new GroupInformationComposer(group.id, false));
    });

    const status = group.membershipType;
    const isMember = status === GroupMembershipType.MEMBER;
    const isNotMember = status === GroupMembershipType.NOT_MEMBER;
    const canJoin = isNotMember && (group.type === GroupType.REGULAR || group.type === 4);
    const canRequest = isNotMember && group.type === GroupType.EXCLUSIVE;
    const isClosed = isNotMember && group.type === GroupType.PRIVATE;
    const canLeave = group.isGuild && !group.isOwner && isMember;
    const canFavourite = group.isGuild && isMember;
    const canManage = group.isGuild && group.isOwner;
    const canInvite = group.isGuild && (group.isOwner || group.isAdmin);
    const hasRoom = group.roomId > -1;
    const ownerName = owner?.username || group.ownerName;
    const groupId = localizeWithFallback('profile.banner.group.id', 'Grup kimliği: %id%', ['id'], [group.id.toString()]).replace('%id%', group.id.toString());
    const description = [group.description, `(${groupId})`].filter((part) => part.trim().length).join(' ');

    const openOwner = () => {
        if (owner) GetUserProfile(owner.id);
        else if (group.ownerName) SendMessageComposer(new GetExtendedProfileByNameMessageComposer(group.ownerName));
    };

    const toggleFavourite = () => SendMessageComposer(group.isFavorite ? new GroupUnfavoriteComposer(group.id) : new GroupFavoriteComposer(group.id));

    const joinGroup = () => {
        setJoinSent(true);
        TryJoinGroup(group.id);
    };

    return (
        <div className="volt-group-panel">
            <div className="volt-group-panel__side">
                <div className="volt-group-panel__badge">
                    <LayoutBadgeImageView badgeCode={group.badge} isGroup scale={2} />
                </div>
                <button type="button" className="volt-group-panel__owner" disabled={!ownerName} onClick={openOwner}>
                    <span className="volt-group-panel__owner-avatar">
                        {owner?.figure && <LayoutAvatarImageView figure={owner.figure} direction={2} />}
                    </span>
                    <span className="volt-group-panel__owner-name">{ownerName}</span>
                </button>
                {canFavourite && (
                    <button type="button" className="volt-group-panel__button is-favourite" onClick={toggleFavourite}>
                        <img src={favouriteIcon} alt="" draggable={false} />
                        <span>{LocalizeText(group.isFavorite ? 'group.clearfavourite' : 'group.makefavourite')}</span>
                    </button>
                )}
                {canManage && (
                    <button type="button" className="volt-group-panel__link" onClick={() => GetGroupManager(group.id)}>
                        <img src={manageIcon} alt="" draggable={false} />
                        <span>{LocalizeText('group.manage')}</span>
                    </button>
                )}
                {canInvite && (
                    <button type="button" className="volt-group-panel__link" onClick={() => useGroupsWindowStore.getState().openInviteFriends(group.id, group.title)}>
                        <img src={invitesIcon} alt="" draggable={false} />
                        <span>{LocalizeText('groups.invite_friends.title')}</span>
                    </button>
                )}
            </div>
            <div className="volt-group-panel__main">
                <div className="volt-group-panel__name">{group.title}</div>
                <div className="volt-group-panel__facts">
                    <div className="volt-group-panel__fact is-created">
                        <img src={createdIcon} alt="" draggable={false} />
                        <span>
                            {localizeWithFallback('profile.banner.group.created', 'Oluşturulma tarihi:')}
                            <br />
                            {group.createdAt}
                        </span>
                    </div>
                    <div className="volt-group-panel__fact">
                        <img src={membersIcon} alt="" draggable={false} />
                        <span className="volt-group-panel__fact-links">
                            <button type="button" className="volt-group-panel__text-link is-bold" onClick={() => GetGroupMembers(group.id, 0)}>
                                {LocalizeText('group.membercount', ['totalMembers'], [group.membersCount.toString()])}
                            </button>
                            {group.pendingRequestsCount > 0 && (
                                <button type="button" className="volt-group-panel__text-link" onClick={() => GetGroupMembers(group.id, 2)}>
                                    {LocalizeText('group.pendingmembercount', ['amount'], [group.pendingRequestsCount.toString()])}
                                </button>
                            )}
                        </span>
                    </div>
                </div>
                <div className="volt-group-panel__description">{description}</div>
                {status === GroupMembershipType.REQUEST_PENDING && <div className="volt-group-panel__note">{LocalizeText('group.membershippending')}</div>}
                {isClosed && <div className="volt-group-panel__note">{LocalizeText('groups.detail.closed')}</div>}
                {(hasRoom || group.hasForum) && (
                    <div className="volt-group-panel__pair">
                        {hasRoom && (
                            <button type="button" className="volt-group-panel__button is-room" onClick={() => TryVisitRoom(group.roomId)}>
                                <img src={roomIcon} alt="" draggable={false} />
                                <span>{LocalizeText('group.linktobase', ['room_name'], [group.roomName])}</span>
                            </button>
                        )}
                        {group.hasForum && (
                            <button type="button" className="volt-group-panel__button is-forum" onClick={() => CreateLinkEvent('groupforum/' + group.id)}>
                                <img src={forumIcon} alt="" draggable={false} />
                                <span>{localizeWithFallback('group.forum', 'Grup forumu')}</span>
                            </button>
                        )}
                    </div>
                )}
                {(canJoin || canRequest) && (
                    <button type="button" className="volt-group-panel__button is-join" disabled={joinSent} onClick={joinGroup}>
                        <img className="volt-group-panel__join-icon" src={joinIcon} alt="" draggable={false} />
                        <span>{LocalizeText(canRequest ? 'group.requestmembership' : 'group.join')}</span>
                    </button>
                )}
                {canLeave && (
                    <button type="button" className="volt-group-panel__button is-delete" onClick={leave}>
                        <img src={leaveIcon} alt="" draggable={false} />
                        <span>{LocalizeText('group.leave')}</span>
                    </button>
                )}
                {canDelete && (
                    <button type="button" className="volt-group-panel__button is-delete" onClick={deleteGroup}>
                        <img src={deleteIcon} alt="" draggable={false} />
                        <span>{LocalizeText('group.delete')}</span>
                    </button>
                )}
            </div>
        </div>
    );
};

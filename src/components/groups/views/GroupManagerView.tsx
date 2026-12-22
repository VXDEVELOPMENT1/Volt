import { GroupInformationEvent, GroupSettingsEvent, HabboGroupDeactivatedMessageEvent } from '@volt/renderer';
import { FC, useState } from 'react';
import { GroupBadgePart, IGroupData, LocalizeText } from '../../../api';
import headerBadge from '../../../assets/images/groups/native/group_UI_badge.png';
import headerColors from '../../../assets/images/groups/native/group_UI_colors.png';
import headerIdentity from '../../../assets/images/groups/native/group_UI_identity.png';
import headerSettings from '../../../assets/images/groups/native/group_UI_ready.png';
import { VoltCardContentView, VoltCardHeaderView, VoltCardTabsItemView, VoltCardTabsView, VoltCardView } from '../../../common';
import { useMessageEvent } from '../../../hooks';
import { GroupAlert, GroupAlertContext, GroupNativeAlertView } from './GroupNativeAlertView';
import { GroupManagerBadgeTab } from './manager/GroupManagerBadgeTab';
import { GroupManagerColorsTab } from './manager/GroupManagerColorsTab';
import { GroupManagerIdentityTab } from './manager/GroupManagerIdentityTab';
import { GroupManagerSettingsTab } from './manager/GroupManagerSettingsTab';

const TABS: number[] = [1, 2, 3, 5];
const HEADER_IMAGES: Record<number, string> = { 1: headerIdentity, 2: headerBadge, 3: headerColors, 5: headerSettings };

export const GroupManagerView: FC<{}> = () => {
    const [currentTab, setCurrentTab] = useState<number>(1);
    const [closeAction, setCloseAction] = useState<{ action: () => boolean }>(null);
    const [groupData, setGroupData] = useState<IGroupData>(null);
    const [isOwner, setIsOwner] = useState(false);
    const [alert, setAlert] = useState<GroupAlert>(null);

    const saveTab = () => !isOwner || !closeAction?.action || closeAction.action();

    const onClose = () => {
        if (!saveTab()) return;

        setCloseAction(null);
        setGroupData(null);
    };

    const changeTab = (tab: number) => {
        if (tab === currentTab || !saveTab()) return;

        setCurrentTab(tab);
    };

    useMessageEvent<GroupInformationEvent>(GroupInformationEvent, (event) => {
        const parser = event.getParser();

        if (!groupData || groupData.groupId !== parser.id) return;

        setGroupData((previous) => ({
            ...previous,
            groupName: parser.title,
            groupDescription: parser.description,
            groupState: parser.type,
            groupCanMembersDecorate: parser.canMembersDecorate,
            groupMembersCount: parser.membersCount
        }));
    });

    useMessageEvent<GroupSettingsEvent>(GroupSettingsEvent, (event) => {
        const parser = event.getParser();
        const groupBadgeParts: GroupBadgePart[] = [];

        parser.badgeParts.forEach((part) => {
            groupBadgeParts.push(new GroupBadgePart(part.isBase ? GroupBadgePart.BASE : GroupBadgePart.SYMBOL, part.key, part.color, part.position));
        });

        setCurrentTab(1);
        setCloseAction(null);
        setIsOwner(parser.isOwner);
        setGroupData({
            groupId: parser.id,
            groupName: parser.title,
            groupDescription: parser.description,
            groupHomeroomId: parser.roomId,
            groupState: parser.state,
            groupCanMembersDecorate: parser.canMembersDecorate,
            groupMembersCount: parser.membersCount,
            groupColors: [parser.colorA, parser.colorB],
            groupBadgeParts
        });
    });

    useMessageEvent<HabboGroupDeactivatedMessageEvent>(HabboGroupDeactivatedMessageEvent, (event) => {
        if (groupData?.groupId !== event.getParser().groupId) return;

        setCloseAction(null);
        setGroupData(null);
    });

    if (!groupData || groupData.groupId <= 0) return null;

    const tabProps = { groupData, setGroupData, setCloseAction };

    return (
        <GroupAlertContext.Provider value={setAlert}>
            <VoltCardView aria-label={LocalizeText('group.window.title')} className="volt-group-manager" isResizable={false} role="dialog" uniqueKey="group-manager">
                <VoltCardHeaderView headerText={LocalizeText('group.window.title')} onCloseClick={onClose} />
                {isOwner && (
                    <VoltCardTabsView classNames={['volt-group-manager__tabs']} justifyContent="start">
                        {TABS.map((tab) => (
                            <VoltCardTabsItemView key={tab} isActive={currentTab === tab} onClick={() => changeTab(tab)}>
                                {LocalizeText(`group.edit.tab.${tab}`)}
                            </VoltCardTabsItemView>
                        ))}
                    </VoltCardTabsView>
                )}
                <VoltCardContentView className="volt-group-manager__content" overflow="hidden">
                    <div className="volt-group-manager__head">
                        <img alt="" draggable={false} src={HEADER_IMAGES[currentTab]} />
                        <div className="volt-group-manager__head-text">
                            <div className="volt-group-manager__caption">{LocalizeText(`group.edit.tabcaption.${currentTab}`)}</div>
                            <div>{LocalizeText(`group.edit.tabdesc.${currentTab}`)}</div>
                        </div>
                    </div>
                    <div className="volt-group-manager__body">
                        {currentTab === 1 && <GroupManagerIdentityTab {...tabProps} />}
                        {currentTab === 2 && <GroupManagerBadgeTab {...tabProps} />}
                        {currentTab === 3 && <GroupManagerColorsTab {...tabProps} />}
                        {currentTab === 5 && <GroupManagerSettingsTab {...tabProps} />}
                    </div>
                </VoltCardContentView>
            </VoltCardView>
            {alert && <GroupNativeAlertView alert={alert} onClose={() => setAlert(null)} />}
        </GroupAlertContext.Provider>
    );
};

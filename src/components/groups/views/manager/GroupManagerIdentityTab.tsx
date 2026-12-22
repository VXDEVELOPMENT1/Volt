import { GroupSaveInformationComposer } from '@volt/renderer';
import { Dispatch, FC, SetStateAction, useCallback, useEffect, useState } from 'react';
import { IGroupData, LocalizeText, localizeWithFallback, SendMessageComposer } from '../../../../api';
import { useGroupAlert } from '../GroupNativeAlertView';

interface GroupManagerIdentityTabProps {
    groupData: IGroupData;
    setGroupData: Dispatch<SetStateAction<IGroupData>>;
    setCloseAction: Dispatch<SetStateAction<{ action: () => boolean }>>;
}

export const GroupManagerIdentityTab: FC<GroupManagerIdentityTabProps> = ({ groupData, setGroupData, setCloseAction }) => {
    const [groupName, setGroupName] = useState('');
    const [groupDescription, setGroupDescription] = useState('');
    const showAlert = useGroupAlert();

    const saveIdentity = useCallback(() => {
        if (groupName.length > 30 || groupDescription.length >= 255) {
            const message =
                groupName.length > 30
                    ? localizeWithFallback('group.edit.error.name.length', 'Group names can contain up to 30 characters.')
                    : localizeWithFallback('group.edit.error.desc.length', 'Group descriptions can contain up to 254 characters.');

            showAlert({ title: LocalizeText('group.edit.error.title'), message });

            return false;
        }

        SendMessageComposer(new GroupSaveInformationComposer(groupData.groupId, groupName, groupDescription || ''));
        setGroupData((previous) => ({ ...previous, groupName, groupDescription }));

        return true;
    }, [groupData.groupId, groupName, groupDescription, setGroupData, showAlert]);

    useEffect(() => {
        setGroupName(groupData.groupName || '');
        setGroupDescription(groupData.groupDescription || '');
    }, [groupData.groupId, groupData.groupName, groupData.groupDescription]);

    useEffect(() => {
        setCloseAction({ action: saveIdentity });

        return () => setCloseAction(null);
    }, [setCloseAction, saveIdentity]);

    return (
        <div className="volt-group-manager__form">
            <label className="volt-group-manager__field">
                <span className="volt-group-manager__label">{LocalizeText('group.edit.name')}</span>
                <input className="volt-group-manager__input" maxLength={29} type="text" value={groupName} onChange={(event) => setGroupName(event.target.value)} />
            </label>
            <label className="volt-group-manager__field">
                <span className="volt-group-manager__label">{LocalizeText('group.edit.desc')}</span>
                <textarea className="volt-group-manager__input is-multiline" maxLength={254} value={groupDescription} onChange={(event) => setGroupDescription(event.target.value)} />
            </label>
        </div>
    );
};

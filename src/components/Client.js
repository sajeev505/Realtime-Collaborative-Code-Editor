import React from 'react';
import Avatar from 'react-avatar';

const Client = ({username, activeFileName, color}) => {
    return (
        <div className="client">
            <Avatar name={username} size={36} round="8px" color={color} />
            <span className="userName">{username}</span>
            {activeFileName && (
                <span className="clientFileBadge">
                    Editing: {activeFileName}
                </span>
            )}
        </div>
    );
};

export default Client;
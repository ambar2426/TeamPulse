import React, { useState, useEffect, useRef } from 'react';
import { fetchNotifications } from '../../api/mockApi';
import { bindNotificationHandlers } from '../../utils/helpers';
import type { Notification } from '../../api/mockApi';
import './NotificationDropdown.css';

interface Props {
  onClose: () => void;
}

export const NotificationDropdown: React.FC<Props> = ({ onClose }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchNotifications().then(setNotifications);
  }, []);

  // close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    // small delay so the same click that opened it doesn't close it
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 100);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  const handlers = bindNotificationHandlers(notifications, (id) => {
    setSelected(id);
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="notif-dropdown" ref={dropdownRef}>
      <div className="notif-dropdown__header">
        <h3>Notifications</h3>
        {unreadCount > 0 && (
          <span className="notif-dropdown__unread-count">{unreadCount} new</span>
        )}
      </div>
      {selected !== null && (
        <div className="notif-dropdown__viewing">
          Viewing notification #{selected}
        </div>
      )}
      {notifications.length === 0 && (
        <div className="notif-dropdown__empty">No notifications yet</div>
      )}
      {notifications.map((n, idx) => (
        <div
          key={n.id}
          className={`notif-dropdown__item ${!n.read ? 'notif-dropdown__item--unread' : ''}`}
          onClick={handlers[idx]}
        >
          <div className="notif-dropdown__dot" />
          <div className="notif-dropdown__item-content">
            <strong>{n.title}</strong>
            <p>{n.message}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default function NotificationStack({ items }) {
  return (
    <div className="nstack" aria-live="polite" aria-atomic="true">
      {items.map((item) => (
        <div key={item.id} className={`notif ${item.type || ""}`.trim()}>
          {item.message}
        </div>
      ))}
    </div>
  )
}

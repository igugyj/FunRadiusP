interface MomentMoodBadgeProps {
  mood: string;
}

export default function MomentMoodBadge({ mood }: MomentMoodBadgeProps) {
  return <span className="moment-mood-badge">{mood}</span>;
}

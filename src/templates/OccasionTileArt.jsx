import { CalendarDays, Camera, Clapperboard, Compass, DoorOpen, Flower2, Gem, Gift, Heart, Hourglass, Mail, Mountain, Newspaper, PenLine, Ribbon, Route, Sparkles, Star, Ticket } from 'lucide-react';

const icons = {
  arch: DoorOpen, basket: Gift, calendar: CalendarDays, camera: Camera, clapper: Clapperboard, compass: Compass,
  flower: Flower2, gem: Gem, heart: Heart, hourglass: Hourglass, mail: Mail, mountain: Mountain, newspaper: Newspaper,
  pen: PenLine, ribbon: Ribbon, rings: Gem, route: Route, sparkles: Sparkles, star: Star, ticket: Ticket,
};

export function OccasionIcon({ name, ...props }) {
  const Icon = icons[name] || Heart;
  return <Icon aria-hidden="true" {...props} />;
}

export const artUrl = name => '/media/occasion/' + name + '.webp';

export default function OccasionTileArt({ template }) {
  return <>
    {template.image && <img className="occ-tile-photo" src={artUrl(template.image)} alt="" loading="lazy" />}
    {template.sticker ? <img className="occ-tile-sticker" src={artUrl('sticker-' + template.sticker)} alt="" loading="lazy" />
      : <OccasionIcon name={template.icon} className="occ-tile-icon" size={22} />}
  </>;
}

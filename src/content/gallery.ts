export interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

/**
 * All 7 event and hackathon photos shared by Sayandh Raj, stored in `public/photos/`.
 * Ordered so similar shots and same-event photos never sit side by side
 * (including across the circular wrap from slide 7 back to slide 1), while every
 * photo keeps its exact natural aspect ratio.
 */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: "sih-team",
    src: "/photos/innofest-6245.jpg",
    alt: "Six Smart India Hackathon team members in matching dark green Digital University Kerala shirts standing together outdoors",
    caption: "Smart India Hackathon",
    width: 1350,
    height: 1800,
  },
  {
    id: "hackathon-planning",
    src: "/photos/hackathon-planning.jpg",
    alt: "Two team members in Smart India Hackathon shirts sketching ideas on paper at a table",
    caption: "Planning the solution",
    width: 2000,
    height: 1333,
  },
  {
    id: "quantumx-group",
    src: "/photos/quantumx-3332.jpg",
    alt: "Large group of participants gathered indoors beside a QuantumX Foundation banner",
    caption: "QuantumX Foundation",
    width: 1800,
    height: 1350,
  },
  {
    id: "event-laptop-collab",
    src: "/photos/event-img-3300.jpg",
    alt: "Five participants gathered around laptops collaborating during the event",
    caption: "Collaborating on builds",
    width: 1350,
    height: 1800,
  },
  {
    id: "projectx-minerva",
    src: "/photos/projectx-minerva.jpg",
    alt: "Group photo in front of auditorium screens displaying ProjectXMinerva at Vyuham '26",
    caption: "ProjectXMinerva — Vyuham '26",
    width: 2000,
    height: 1500,
  },
  {
    id: "hackathon-teamwork",
    src: "/photos/hackathon-teamwork.jpg",
    alt: "Two team members working closely together at a laptop during the hackathon",
    caption: "Working through it together",
    width: 2000,
    height: 1333,
  },
  {
    id: "quantumx-closing",
    src: "/photos/quantumx-3496.jpg",
    alt: "Group photo of participants on stage during the QuantumX and TinkerHub event",
    caption: "QuantumX and TinkerHub",
    width: 1800,
    height: 1350,
  },
];

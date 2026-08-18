import { useEffect } from 'react';

/** Lightweight SEO hook: sets document title + meta description per page. */
export const useSeo = ({ title, description }) => {
  useEffect(() => {
    const fullTitle = title ? `${title} | SkyVoyage` : 'SkyVoyage — Book Flights to 150+ Destinations';
    document.title = fullTitle;

    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = description;
    }
  }, [title, description]);
};

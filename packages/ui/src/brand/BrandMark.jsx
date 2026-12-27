// Logo mark of the product: three cells of data and a dot (the people and the agent around the
// same table), on a rounded square. The same mark as the website.
const BrandMark = ({ size = 22, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="24" height="24" rx="6" fill="rgb(var(--am-primary))" />
    <rect x="5.25" y="5.25" width="6" height="6" rx="1.65" fill="#fff" />
    <rect x="12.75" y="5.25" width="6" height="6" rx="1.65" fill="#fff" fillOpacity="0.55" />
    <rect x="5.25" y="12.75" width="6" height="6" rx="1.65" fill="#fff" fillOpacity="0.55" />
    <circle cx="15.75" cy="15.75" r="3" fill="#fff" />
  </svg>
);

export default BrandMark;

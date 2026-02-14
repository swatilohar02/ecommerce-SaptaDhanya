// import React, { useState } from 'react';

// function SidebarLinkGroup({
//   children,
//   activecondition,
// }) {

//   const [open, setOpen] = useState(activecondition);

//   const handleClick = () => {
//     setOpen(!open);
//   }

//   return (
//     <li className={`pl-4 pr-3 py-2 rounded-lg mb-0.5 last:mb-0 bg-linear-to-r ${activecondition && 'from-violet-500/[0.12] dark:from-violet-500/[0.24] to-violet-500/[0.04]'}`}>
//       {children(handleClick, open)}
//     </li>
//   );
// }

// export default SidebarLinkGroup;


// import React, { useState } from "react";

// interface SidebarLinkGroupProps {
//   children: (handleClick: () => void, open: boolean) => React.ReactNode;
//   activecondition?: boolean; // optional
// }

// const SidebarLinkGroup: React.FC<SidebarLinkGroupProps> = ({
//   children,
//   activecondition = false,
// }) => {
//   const [open, setOpen] = useState<boolean>(activecondition);

//   const handleClick = () => {
//     setOpen(!open);
//   };

//   return (
//     <li
//       className={`pl-4 pr-3 py-2 rounded-lg mb-0.5 last:mb-0 bg-linear-to-r ${
//         activecondition &&
//         "from-violet-500/[0.12] dark:from-violet-500/[0.24] to-violet-500/[0.04]"
//       }`}
//     >
//       {children(handleClick, open)}
//     </li>
//   );
// };

// export default SidebarLinkGroup;
import React, { useEffect, useState } from "react";

interface SidebarLinkGroupProps {
  children: (handleClick: () => void, open: boolean) => React.ReactNode;
  activecondition?: boolean;
}

const SidebarLinkGroup: React.FC<SidebarLinkGroupProps> = ({
  children,
  activecondition = false,
}) => {
  const [open, setOpen] = useState<boolean>(activecondition);

  
  useEffect(() => {
    if (activecondition) {
      setOpen(true);
    }
  }, [activecondition]);

  const handleClick = () => {
    setOpen((prev) => !prev);
  };

  return (
    <li
      className={`pl-4 pr-3 py-2 rounded-lg mb-0.5 last:mb-0 bg-linear-to-r ${
        activecondition &&
        "from-violet-500/[0.12] dark:from-violet-500/[0.24] to-violet-500/[0.04]"
      }`}
    >
      {children(handleClick, open)}
    </li>
  );
};

export default SidebarLinkGroup;

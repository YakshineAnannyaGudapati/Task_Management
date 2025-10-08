//

interface ProjectPathBreadcrumbProps {
  rightContent?: React.ReactNode;
}

export default function ProjectPathBreadcrumb({ rightContent }: ProjectPathBreadcrumbProps) {
  // Breadcrumb items (you can replace these with dynamic values later)
  const items = ["Projects", "Software Development", "SCM board"];

  return (
    <div className="bg-gray-100 w-screen px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex justify-between items-center w-full">
        <nav className="flex items-center text-sm font-medium text-gray-700 space-x-2">
         {items.map((item, index) => (
          <div key={item} className="flex items-center">
            {/* Breadcrumb item */}
            <span
              className={`${
                index === items.length - 1
                  ? "text-gray-700 font-medium cursor-default"
                  : "text-gray-600 hover:text-gray-800 cursor-pointer"
              }`}
            >
              {item}
            </span>

            {/* Separator */}
            {index < items.length - 1 && (
              <span className="mx-2 text-gray-400">/</span>
            )}
          </div>
        ))}
        </nav>
        <div className="flex justify-end">
          {rightContent}
        </div>
      </div>
    </div>
  );
}

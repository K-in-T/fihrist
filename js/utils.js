const { useEffect, useRef } = React;

window.Icon = function Icon({ name, className = "w-4 h-4" }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || !window.lucide) return;
    const iconDef = window.lucide.icons?.[name];
    if (!iconDef) {
      containerRef.current.innerHTML = "";
      return;
    }
    const svgElement = window.lucide.createElement(iconDef);
    const existingClasses = (svgElement.getAttribute("class") || "").split(" ").filter(Boolean);
    const customClasses = className.split(" ").filter(Boolean);
    svgElement.setAttribute("class", [...existingClasses, ...customClasses].join(" "));
    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(svgElement);
  }, [name, className]);

  return <span ref={containerRef} className="inline-flex items-center justify-center shrink-0" />;
};

window.shuffleArray = function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};
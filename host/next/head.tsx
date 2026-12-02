import theme from '../../generated/theme.json';
export function SiteHead(){return <>{theme.fontStylesheet && <link rel="stylesheet" href={theme.fontStylesheet}/>}</>;}

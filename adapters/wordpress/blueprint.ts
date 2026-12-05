import {Children, Fragment, isValidElement, type ReactNode} from 'react';

const marker = (name: string) => Object.assign((_props: any) => null, {kitName: name});
export const Section = marker('Section'), Text = marker('Text'), Heading = marker('Heading'),
    Paragraphs = marker('Paragraphs'), Image = marker('Image'), Icon = marker('Icon'),
    Background = marker('Background'), Buttons = marker('Buttons'), SocialLinks = marker('SocialLinks'), Button = marker('Button'), Link = marker('Link'), List = marker('List'),
    Form = marker('Form'), Records = marker('Records'), Categories = marker('Categories'), RecordEdit = marker('RecordEdit'), RecordImage = marker('RecordImage'),
    RecordDate = marker('RecordDate'), RecordTitle = marker('RecordTitle'), RecordExcerpt = marker('RecordExcerpt'), RecordLink = marker('RecordLink'),
    RecordIndex = marker('RecordIndex'), Drag = marker('Drag'), Cols = marker('Cols'), Toggle = marker('Toggle'),
    Choice = marker('Choice'), Show = marker('Show'), Area = marker('Area'), Gallery = marker('Gallery'), Toc = marker('Toc'),
    Accordion = marker('Accordion'), AccordionItem = marker('AccordionItem'), AccordionTrigger = marker('AccordionTrigger'), AccordionContent = marker('AccordionContent'), AccordionProgress = marker('AccordionProgress'),
    Slider = marker('Slider'), SliderButton = marker('SliderButton'), SliderPagination = marker('SliderPagination'), RecordText = marker('RecordText'), RecordContent = marker('RecordContent'), Media = marker('Media');

function describe(node: ReactNode): any[] {
    return Children.toArray(node).flatMap(child => {
        if (!isValidElement(child)) return [{type: '#text', value: String(child)}];
        if (child.type === Fragment) return describe((child.props as any).children);
        const onlyTag = (child.type as any).kitOnlyTag === true;
        const sourceProps = onlyTag ? (child.props as any).elementProps : child.props;
        const props = {...sourceProps as any};
        delete props.children;
        const type = onlyTag ? (child.props as any).tag : typeof child.type === 'string' ? child.type : (child.type as any).kitName;
        // Stateful project components mount through the existing browser island.
        // Preserve declarative children as the PHP fallback, without serializing callback props.
        if (!type) return [{type: 'ClientComponent', props: {}, children: describe((child.props as any).children)}];
        // A record render function needs the live collection and runs in the browser island.
        if (type === 'Drag' && props.sync) return [{type:'ClientComponent',props:{},children:[]}];
        if (type === 'Records' && typeof (sourceProps as any).children === 'function')
            return [{type: 'ClientComponent', props: {}, children: []}];
        if (type === 'Categories' && props.tab !== undefined) props.tab = describe(props.tab);
        for (const [key, value] of Object.entries(props)) if (typeof value === 'function') throw new Error(`WordPress compiler: callback ${key} cannot be serialized`);
        return [{type, props, children: describe((sourceProps as any).children)}];
    });
}

export function section(meta: any, View: () => ReactNode) {
    const template = describe(View());
    const mark=(nodes:any[])=>{for(const node of nodes){if(node.type==='Section')node.props['data-site-section']='site/'+meta.slug;mark(node.children??[]);}};mark(template);
    const staticTypes = new Set(['#text','Section','Text','Heading','Paragraphs','Image','Icon','Background','Buttons','SocialLinks','Button','Link','Show','Toggle','Choice']);
    const isStatic = (nodes:any[]):boolean => nodes.every(node => (staticTypes.has(node.type) || /^[a-z]/.test(node.type)) && isStatic(node.children ?? []));
    return {name: 'site/' + meta.slug, title: meta.title, template, static: isStatic(template)};
}

// Archive state is evaluated by the existing WordPress browser island, never during extraction.
export const Archive = marker('ClientComponent'), ArchiveFilters = marker('ClientComponent'),
    ArchiveSortControl = marker('ClientComponent'), ArchiveSearch = marker('ClientComponent'),
    ArchiveStatus = marker('ClientComponent'), ArchiveResults = marker('ClientComponent'),
    ArchiveReset = marker('ClientComponent'), ArchivePagination = marker('ClientComponent');
export const useArchive = (): any => { throw new Error('Archive state is only available inside its runtime provider.'); };

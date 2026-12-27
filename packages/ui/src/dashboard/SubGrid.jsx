import { Responsive } from "react-grid-layout";
import { Tooltip } from "@/ui";

import cacheHelper from "../helpers/cache";
import modelsUtils from "../helpers/models";
import FieldValue from "../data/FieldValue";
import useElementWidth from "./useElementWidth";
import { WidgetHeader } from "./Widget";

// Wrapper widget of an overview page: a titled block with fields of the item. Read only.
// blocks: the "field" blocks of the wrapper

const SubGrid = (props) => {
  const [widthRef, width] = useElementWidth();
  const modelSetting = cacheHelper.getModelConfig(props.model);

  const showField = (block) => {
    const data = block.data;
    if (!data) {
      return null;
    }
    const showTitle = !!data.dont_show_field_title === false;
    const label = data.title || modelsUtils.getFieldLabel(props.model, data.field_name);
    return (
      <div className="min-w-0">
        {showTitle && (
          <Tooltip label={label !== data.field_name ? data.field_name : null}>
            <div className="mb-0.5 truncate text-xs text-muted">{label}</div>
          </Tooltip>
        )}
        <div className="min-w-0 font-medium text-foreground [overflow-wrap:anywhere]">
          <FieldValue data={props.itemData} attr={data.field_name} modelConfig={modelSetting} concat={false} />
        </div>
      </div>
    );
  };

  const blocksToShow = props.blocks || [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <WidgetHeader title={props.block.data && props.block.data.title} />
      <div className="relative mt-2 min-h-0 flex-1">
        {/* The width is measured before the grid is shown: rendered at a width of 0 first, the fields would slide
            to their place */}
        {width === 0 && <div ref={widthRef} className="min-h-full" />}
        {width > 0 && (
          <Responsive
            innerRef={widthRef}
            className="min-h-full"
            width={width}
            cols={{ lg: 12, md: 12, sm: 12, xs: 12, xxs: 12 }}
            rowHeight={30}
            containerPadding={[0, 0]}
            margin={[12, 10]}
            isDraggable={false}
            isResizable={false}
            isDroppable={false}
          >
            {blocksToShow.map((block) => (
              <div
                key={block._id}
                data-grid={{ x: block.x, y: block.y, w: block.w, h: block.h, static: true }}
                className="relative rounded bg-background"
              >
                {block.type === "field" && showField(block)}
              </div>
            ))}
          </Responsive>
        )}
      </div>
    </div>
  );
};

export default SubGrid;

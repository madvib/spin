<script lang="ts">
import { select } from "@spinjs/components/select";

const view = props({ label: "Technologies" });

const s = select({
  items: [
    { "value": "javascript", "label": "JavaScript" },
    { "value": "typescript", "label": "TypeScript" },
    { "value": "react", "label": "React" },
    { "value": "vue", "label": "Vue" },
    { "value": "nodejs", "label": "Node.js" },
    { "value": "python", "label": "Python" },
    { "value": "java", "label": "Java" },
    { "value": "postgresql", "label": "PostgreSQL" },
    { "value": "mongodb", "label": "MongoDB" },
    { "value": "redis", "label": "Redis" },
  ],
  multiple: true,
});
</script>
<include file="./basic.spin" />

<script setup lang="ts">
import { ref } from "vue";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

const dialog = ref<HTMLDialogElement | null>(null);
</script>

<template>
  <fieldset>
    <legend>Release to production</legend>
    <p :class="ui({ color: tokens.color.text_muted })">
      Native dialog styled by Spin tokens; Escape or Cancel closes it.
    </p>
    <button :class="button({ tone: 'primary' })" type="button" @click="dialog?.showModal()">
      Open dialog
    </button>
    <dialog ref="dialog">
      <form
        method="dialog"
        :class="ui({ display: 'flex', flexDirection: 'column', gap: tokens.spacing[4] })"
      >
        <header>
          <h2>Confirm deployment</h2>
        </header>
        <p :class="ui({ color: tokens.color.text_muted })">
          Promote build 2.4.0 to all production regions?
        </p>
        <footer>
          <button value="cancel">Cancel</button>
          <button :class="button({ tone: 'primary' })" value="confirm">Deploy now</button>
        </footer>
      </form>
    </dialog>
  </fieldset>
</template>
